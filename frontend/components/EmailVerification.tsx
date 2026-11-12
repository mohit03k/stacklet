"use client";

import { useEffect, useState } from "react";
import axiosInstance from "@/lib/axiosinstance";

interface Account {
  email: string;
  emailVerified: boolean;
}

function errorMessage(error: unknown) {
  const response = (error as { response?: { data?: { message?: string } } })?.response;
  return response?.data?.message || "Something went wrong. Please try again.";
}

export default function EmailVerification() {
  const [account, setAccount] = useState<Account | null>(null);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    axiosInstance.get<{ data: Account }>("/user/me")
      .then((res) => { if (active) setAccount(res.data.data); })
      .catch((error: unknown) => { if (active) setError(errorMessage(error)); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (seconds === 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function sendCode() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await axiosInstance.patch("/user/verification/request", { channel: "email" });
      setSent(true);
      setCode("");
      setSeconds(60);
      setMessage("Code sent. Check your email; it expires in 5 minutes.");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await axiosInstance.patch("/user/verification/verify", { channel: "email", code });
      // Fetch the saved status instead of relying on the browser's old user data.
      const res = await axiosInstance.get<{ data: Account }>("/user/me");
      setAccount(res.data.data);
      setSent(false);
      setMessage("Email verified successfully.");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 rounded-md border border-gray-200 p-4 text-sm">
      <h2 className="mb-3 text-lg">Account verification</h2>
      {!account && !error && <p className="text-gray-500">Loading account...</p>}
      {account && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="break-all">{account.email}</p>
              <p className={`mt-1 text-xs ${account.emailVerified ? "text-green-700" : "text-gray-500"}`}>
                {account.emailVerified ? "Verified" : "Not verified"}
              </p>
            </div>
            {!account.emailVerified && (
              <button type="button" disabled={busy || seconds > 0} onClick={sendCode} className="rounded border border-blue-600 px-3 py-2 text-blue-600 disabled:opacity-50">
                {seconds > 0 ? `Resend in ${seconds}s` : sent ? "Resend OTP" : "Send OTP"}
              </button>
            )}
          </div>
          {sent && !account.emailVerified && (
            <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); verifyCode(); }}>
              <div>
                <label htmlFor="email-otp" className="mb-1 block text-xs">Verification code</label>
                <input id="email-otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} className="w-40 rounded border border-gray-300 p-2" placeholder="6-digit code" />
              </div>
              <button type="submit" disabled={busy || code.length !== 6} className="rounded bg-[#1A75CF] px-3 py-2 text-white disabled:opacity-50">
                {busy ? "Please wait..." : "Verify"}
              </button>
            </form>
          )}
        </>
      )}
      {message && <p role="status" className="mt-3 text-green-700">{message}</p>}
      {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
    </section>
  );
}
