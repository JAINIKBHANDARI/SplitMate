import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "../providers/auth";
import { useTheme } from "../providers/theme";
import { api } from "../lib/api";
import { currencies, formData, useSave } from "../lib/data";
import { Avatar, Button, Choice, Field, Notice, Password, Select } from "../components/ui";

const preferences = {
  emailInvites: "Group invitations",
  recurringReminders: "Recurring reminders",
  budgetAlerts: "Budget alerts",
  settlementUpdates: "Settlement updates",
};
export default function Profile() {
  const { user, signOut, me, accept } = useAuth();
  const { themePreference, setThemePreference } = useTheme();
  const navigate = useNavigate();
  const [error, set] = useState("");
  const profile = useSave(
    (body) => api.patch("/users/me", body),
    () => me.refetch(),
  );
  const password = useMutation({
    mutationFn: (body) => api.post("/auth/change-password", body),
    onSuccess: (data) => accept(data, !!localStorage.getItem("splitmate_token")),
  });
  const logout = useMutation({
    mutationFn: () => api.post("/auth/logout-all"),
    onSuccess: () => {
      signOut();
      navigate("/login", { replace: true });
    },
  });
  function update(e) {
    e.preventDefault();
    const data = formData(e.currentTarget);
    const notificationPreferences = {};
    for (const key of Object.keys(preferences)) {
      notificationPreferences[key] = !!data[key];
      delete data[key];
    }
    if (!profile.isPending) profile.mutate({ ...data, notificationPreferences });
  }
  function changePassword(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = formData(form);
    if (data.newPassword !== data.confirmPassword) return set("Passwords don’t match.");
    set("");
    if (!password.isPending) password.mutate(data, { onSuccess: () => form.reset() });
  }
  return (
    <div className="profile-page">
      <header className="page-head">
        <h1>Profile & settings</h1>
      </header>
      <section className="settings-part">
        <div>
          <h2>Personal details</h2>
          <div className="row">
            <Avatar user={user} />
            <div>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </div>
          </div>
          {user.googleLinked && <small>Google account linked</small>}
        </div>
        <form
          className="stack"
          onSubmit={update}
          onChange={() => {
            if (!profile.isPending) profile.reset();
          }}
        >
          <Field
            name="name"
            label="Name"
            autoComplete="name"
            required
            pattern=".*\S.*"
            defaultValue={user.name}
          />
          <div className="fields">
            <Select
              label="Default currency"
              name="defaultCurrency"
              defaultValue={user.defaultCurrency}
            >
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Field name="timezone" label="Timezone" required defaultValue={user.timezone} />
          </div>
          <div className="fields">
            <Field name="upiId" label="UPI ID" defaultValue={user.upiId} />
            <Field
              label="Phone"
              type="tel"
              name="phone"
              autoComplete="tel"
              defaultValue={user.phone}
            />
          </div>
          <fieldset>
            <legend>Notification preferences</legend>
            <div className="preferences">
              {Object.entries(preferences).map(([key, text]) => (
                <label className="check" key={key}>
                  <input
                    type="checkbox"
                    name={key}
                    defaultChecked={user.notificationPreferences?.[key] !== false}
                  />
                  {text}
                </label>
              ))}
            </div>
          </fieldset>
          <Notice error={profile.error}>{profile.isSuccess ? "Profile saved." : null}</Notice>
          <div>
            <Button busy={profile.isPending}>Save profile</Button>
          </div>
        </form>
      </section>
      <section className="settings-part">
        <div>
          <h2>Appearance</h2>
          <p>Use your device theme or choose a mode.</p>
        </div>
        <Choice
          options={{ light: "Light", dark: "Dark", system: "System" }}
          value={themePreference}
          onChange={setThemePreference}
          label="Theme"
        />
      </section>
      <section className="settings-part">
        <div>
          <h2>Password</h2>
          <p>Changing your password signs out other sessions.</p>
        </div>
        {user.hasPassword === false ? (
          <Link className="text-link" to="/forgot-password">
            Set a password by email
          </Link>
        ) : (
          <form
            className="stack"
            onSubmit={changePassword}
            onChange={() => {
              set("");
              if (!password.isPending) password.reset();
            }}
          >
            <input type="hidden" autoComplete="username" value={user.email} />
            <Password
              label="Current password"
              name="currentPassword"
              autoComplete="current-password"
            />
            <Password
              label="New password"
              name="newPassword"
              minLength={8}
              autoComplete="new-password"
            />
            <Password
              label="Confirm password"
              name="confirmPassword"
              minLength={8}
              autoComplete="new-password"
            />
            <Notice error={error || password.error}>
              {password.isSuccess ? "Password updated." : null}
            </Notice>
            <div>
              <Button variant="secondary" busy={password.isPending}>
                Change password
              </Button>
            </div>
          </form>
        )}
      </section>
      <section className="settings-part">
        <h2>Sessions</h2>
        <div>
          <Button variant="secondary" onClick={() => logout.mutate()} busy={logout.isPending}>
            Sign out of all devices
          </Button>
          <Notice error={logout.error} />
        </div>
      </section>
      <div className="inline-actions">
        <Link to="/privacy" className="text-link">
          Privacy
        </Link>
        <Link to="/terms" className="text-link">
          Terms
        </Link>
      </div>
    </div>
  );
}
