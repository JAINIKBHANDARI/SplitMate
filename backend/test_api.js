const test = async () => {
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

  console.log("1. Health check...");
  const health = await req("/health");
  console.log("Health OK:", health);

  const email1 = `alice_${Date.now()}@example.com`;
  const email2 = `bob_${Date.now()}@example.com`;

  console.log("2. Register User 1...");
  const reg1 = await req("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name: "Alice Wonderland", email: email1, password: "password123" })
  });
  const token1 = reg1.token;
  console.log("User 1 registered:", reg1.user.name, "token:", Boolean(token1));

  console.log("3. Register User 2...");
  const reg2 = await req("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name: "Bob Builder", email: email2, password: "password123" })
  });
  const token2 = reg2.token;
  console.log("User 2 registered:", reg2.user.name);

  console.log("4. Verify Login User 1...");
  const login1 = await req("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email1, password: "password123" })
  });
  console.log("Login OK, user:", login1.user.email);

  const authHeader1 = { Authorization: `Bearer ${token1}` };
  const authHeader2 = { Authorization: `Bearer ${token2}` };

  console.log("5. Test Get Current User...");
  const me = await req("/auth/me", { headers: authHeader1 });
  console.log("Me OK:", me.user.name);

  console.log("6. Create Group...");
  const groupRes = await req("/groups", {
    method: "POST",
    headers: authHeader1,
    body: JSON.stringify({ name: "Goa Trip", description: "Vacation expenses", currency: "INR" })
  });
  const group = groupRes.group;
  console.log("Group created:", group.name, group._id);

  console.log("7. Add Bob to Group...");
  const addRes = await req(`/groups/${group._id}/members`, {
    method: "POST",
    headers: authHeader1,
    body: JSON.stringify({ email: email2 })
  });
  console.log("Bob added, total members:", addRes.members.length);

  console.log("8. Create Expense in Group...");
  const expenseRes = await req(`/groups/${group._id}/expenses`, {
    method: "POST",
    headers: authHeader1,
    body: JSON.stringify({
      title: "Seafood Dinner",
      amountMinor: 200000,
      category: "Food",
      paidBy: reg1.user._id,
      splitType: "equal",
      participants: [
        { userId: reg1.user._id, included: true },
        { userId: reg2.user._id, included: true }
      ]
    })
  });
  console.log("Expense created:", expenseRes.expense.title, "amountMinor:", expenseRes.expense.amountMinor);

  console.log("9. Fetch Group Expenses...");
  const expensesList = await req(`/groups/${group._id}/expenses`, { headers: authHeader1 });
  console.log("Expenses fetched:", expensesList.expenses.length);

  console.log("10. Fetch Balances & Suggestions...");
  const balancesRes = await req(`/groups/${group._id}/balances`, { headers: authHeader1 });
  console.log("Balances:", balancesRes.balances.length, "Suggestions:", balancesRes.suggestions);

  console.log("11. Record Settlement...");
  const settleRes = await req(`/groups/${group._id}/settlements`, {
    method: "POST",
    headers: authHeader2,
    body: JSON.stringify({
      fromUserId: reg2.user._id,
      toUserId: reg1.user._id,
      amountMinor: 100000,
      status: "sent"
    })
  });
  console.log("Settlement recorded:", settleRes.settlement._id, "status:", settleRes.settlement.status);

  console.log("12. Update Settlement to Completed...");
  const updateSettle = await req(`/groups/${group._id}/settlements/${settleRes.settlement._id}`, {
    method: "PATCH",
    headers: authHeader1,
    body: JSON.stringify({ status: "completed" })
  });
  console.log("Settlement updated:", updateSettle.settlement.status);

  console.log("13. Fetch Activity Timeline...");
  const activityRes = await req(`/groups/${group._id}/activity`, { headers: authHeader1 });
  console.log("Activities fetched:", activityRes.activity.length, "latest:", activityRes.activity[0]?.message);

  console.log("14. Fetch Dashboard Overview...");
  const dashRes = await req("/dashboard", { headers: authHeader1 });
  console.log("Dashboard OK:", dashRes.summary);

  console.log("\nALL BACKEND API AND DATA INTEGRATION TESTS PASSED 100%!");
};
test().catch(err => { console.error("TEST FAILED:", err); process.exit(1); });
