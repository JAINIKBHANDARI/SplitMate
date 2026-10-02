const testAll = async () => {
  const base = "http://localhost:5000/api";
  const jsonHeaders = { "Content-Type": "application/json" };
  const req = async (path, opts = {}) => {
    const res = await fetch(`${base}${path}`, {
      ...opts,
      headers: { ...jsonHeaders, ...(opts.headers || {}) }
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) throw new Error(`${opts.method || "GET"} ${path} (${res.status}): ${JSON.stringify(data)}`);
    return data;
  };

  console.log("=== STARTING FULL SPLITMATE VERIFICATION ===");

  // 1. Forgot & Reset Password Flow
  console.log("\n[TEST 1] Forgot Password & Reset Password Flow...");
  const resetEmail = `forgot_test_${Date.now()}@example.com`;
  const originalPass = "old_password_123";
  const newPass = "new_secret_password_456";

  const signupRes = await req("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name: "Forgot Tester", email: resetEmail, password: originalPass })
  });
  console.log("✓ User created:", signupRes.user.email);

  const forgotRes = await req("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email: resetEmail })
  });
  console.log("✓ Forgot password response:", forgotRes.message);
  if (!forgotRes.resetToken) throw new Error("Forgot password did not return resetToken");
  console.log("✓ Reset token generated:", forgotRes.resetToken.substring(0, 10) + "...");

  const resetRes = await req("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token: forgotRes.resetToken, password: newPass })
  });
  console.log("✓ Reset password completed:", resetRes.message);

  // Try login with old password (MUST FAIL)
  let oldLoginFailed = false;
  try {
    await req("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: resetEmail, password: originalPass })
    });
  } catch (e) {
    oldLoginFailed = true;
    console.log("✓ Old password properly rejected (Security check passed)");
  }
  if (!oldLoginFailed) throw new Error("Old password was accepted after reset!");

  // Try login with new password (MUST SUCCEED)
  const newLoginRes = await req("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: resetEmail, password: newPass })
  });
  console.log("✓ Logged in with new password successfully! Token:", Boolean(newLoginRes.token));

  // 2. Multi-user Group, Expense CRUD, Settle Up
  console.log("\n[TEST 2] Group Setup & Member Management...");
  const userAEmail = `user_a_${Date.now()}@example.com`;
  const userBEmail = `user_b_${Date.now()}@example.com`;

  const userA = await req("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name: "Aarav Sharma", email: userAEmail, password: "Password123!" })
  });
  const userB = await req("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name: "Rahul Verma", email: userBEmail, password: "Password123!" })
  });

  const authA = { Authorization: `Bearer ${userA.token}` };
  const authB = { Authorization: `Bearer ${userB.token}` };

  const groupRes = await req("/groups", {
    method: "POST",
    headers: authA,
    body: JSON.stringify({ name: "Manali Trip", description: "Weekend mountain trip", currency: "INR" })
  });
  const groupId = groupRes.group._id;
  console.log("✓ Group created:", groupRes.group.name, groupId);

  await req(`/groups/${groupId}/members`, {
    method: "POST",
    headers: authA,
    body: JSON.stringify({ email: userBEmail })
  });
  console.log("✓ Rahul added to Manali Trip group");

  // 3. Add Expense
  console.log("\n[TEST 3] Add Expense (Aarav pays ₹1,000 split equally with Rahul)...");
  const addExpRes = await req(`/groups/${groupId}/expenses`, {
    method: "POST",
    headers: authA,
    body: JSON.stringify({
      title: "Cottage Stay",
      amountMinor: 100000,
      amount: 1000,
      category: "Home",
      paidBy: userA.user._id,
      splitType: "equal",
      participants: [
        { userId: userA.user._id, included: true },
        { userId: userB.user._id, included: true }
      ]
    })
  });
  const expenseId = addExpRes.expense._id;
  console.log("✓ Expense created:", addExpRes.expense.title, "ID:", expenseId);

  // Check balance: Rahul should owe Aarav ₹500
  let balRes = await req(`/groups/${groupId}/balances`, { headers: authA });
  console.log("✓ Balance suggestions:", balRes.suggestions);
  const debt1 = balRes.suggestions.find(s => s.fromUserId.toString() === userB.user._id.toString());
  if (!debt1 || debt1.amountMinor !== 50000) {
    throw new Error(`Expected Rahul to owe Aarav 50000 minor, got: ${JSON.stringify(debt1)}`);
  }
  console.log("✓ Balance verified: Rahul owes Aarav ₹500");

  // 4. Edit Expense
  console.log("\n[TEST 4] Edit Expense (Change amount to ₹2,000, title to 'Luxury Cottage Stay')...");
  const editExpRes = await req(`/groups/${groupId}/expenses/${expenseId}`, {
    method: "PATCH",
    headers: authA,
    body: JSON.stringify({
      title: "Luxury Cottage Stay",
      amountMinor: 200000,
      amount: 2000,
      category: "Home",
      paidBy: userA.user._id,
      splitType: "equal",
      participants: [
        { userId: userA.user._id, included: true },
        { userId: userB.user._id, included: true }
      ]
    })
  });
  console.log("✓ Expense edited successfully:", editExpRes.expense.title, "Amount:", editExpRes.expense.amount);

  balRes = await req(`/groups/${groupId}/balances`, { headers: authA });
  const debt2 = balRes.suggestions.find(s => s.fromUserId.toString() === userB.user._id.toString());
  if (!debt2 || debt2.amountMinor !== 100000) {
    throw new Error(`Expected Rahul to owe Aarav 100000 minor after edit, got: ${JSON.stringify(debt2)}`);
  }
  console.log("✓ Recalculated balance verified: Rahul now owes Aarav ₹1,000");

  // 5. Settle Up
  console.log("\n[TEST 5] Settle Up (Rahul settles ₹600 with Aarav)...");
  const settleRes = await req(`/groups/${groupId}/settlements`, {
    method: "POST",
    headers: authB,
    body: JSON.stringify({
      fromUserId: userB.user._id,
      toUserId: userA.user._id,
      amountMinor: 60000,
      amount: 600,
      method: "upi",
      status: "completed"
    })
  });
  console.log("✓ Settlement recorded:", settleRes.settlement._id, "status:", settleRes.settlement.status);

  balRes = await req(`/groups/${groupId}/balances`, { headers: authA });
  const debt3 = balRes.suggestions.find(s => s.fromUserId.toString() === userB.user._id.toString());
  if (!debt3 || debt3.amountMinor !== 40000) {
    throw new Error(`Expected Rahul to owe Aarav 40000 minor after partial settlement, got: ${JSON.stringify(debt3)}`);
  }
  console.log("✓ Recalculated balance verified: Rahul now owes Aarav ₹400 (₹1000 - ₹600)");

  // Settle remaining ₹400
  console.log("\n[TEST 5b] Settle Remaining ₹400 (Full settlement)...");
  await req(`/groups/${groupId}/settlements`, {
    method: "POST",
    headers: authB,
    body: JSON.stringify({
      fromUserId: userB.user._id,
      toUserId: userA.user._id,
      amountMinor: 40000,
      amount: 400,
      method: "cash",
      status: "completed"
    })
  });
  balRes = await req(`/groups/${groupId}/balances`, { headers: authA });
  console.log("✓ Suggestions after full settlement:", balRes.suggestions);
  if (balRes.suggestions.length !== 0) {
    throw new Error(`Expected 0 suggestions after full settlement, got ${balRes.suggestions.length}`);
  }
  console.log("✓ Full settlement verified: Everyone is all settled up!");

  // 6. Delete Expense
  console.log("\n[TEST 6] Add and Delete Expense Verification...");
  const tempExp = await req(`/groups/${groupId}/expenses`, {
    method: "POST",
    headers: authA,
    body: JSON.stringify({
      title: "Temporary Snack",
      amountMinor: 30000,
      amount: 300,
      paidBy: userA.user._id,
      splitType: "equal",
      participants: [
        { userId: userA.user._id, included: true },
        { userId: userB.user._id, included: true }
      ]
    })
  });
  console.log("✓ Created temp expense:", tempExp.expense._id);

  const delRes = await req(`/groups/${groupId}/expenses/${tempExp.expense._id}`, {
    method: "DELETE",
    headers: authA
  });
  console.log("✓ Deleted temp expense:", delRes.message);

  const listAfterDel = await req(`/groups/${groupId}/expenses`, { headers: authA });
  const exists = listAfterDel.expenses.some(e => e._id === tempExp.expense._id);
  if (exists) throw new Error("Deleted expense still found in expenses list!");
  console.log("✓ Expense confirmed permanently deleted from database");

  console.log("\n==================================================");
  console.log(">>> ALL END-TO-END VERIFICATION TESTS PASSED 100% <<<");
  console.log("==================================================");
};

testAll().catch(err => {
  console.error("FATAL ERROR IN TEST:", err);
  process.exit(1);
});
