"use client";

import { useState } from "react";
import Link from "next/link";
import { Layers } from "lucide-react";
import axiosInstance from "@/lib/axiosinstance";
import { useAuth } from "@/lib/AuthContext";

export default function ForgotPasswordPage() {
  const { user, Logout } = useAuth();
  const [channel, setChannel] = useState("email");
  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function generatePassword() {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    // Rejection sampling avoids bias when choosing a random letter.
    let result = "";
    while (result.length < 20) {
      const value = crypto.getRandomValues(new Uint8Array(1))[0]!;
      if (value < 208) result += letters[value % 52];
    }
    setPassword(result);
  }

  async function submit() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!sent) {
        const res = await axiosInstance.post<{ message: string }>("/user/forgot-password", { channel, contact: contact.trim() });
        setSent(true);
        setMessage(res.data.message);
      } else {
        const res = await axiosInstance.post<{ message: string }>("/user/reset-password", { channel, contact: contact.trim(), code, password });
        if (user) await Logout();
        else { localStorage.removeItem("user"); localStorage.removeItem("token"); }
        setDone(true);
        setMessage(res.data.message);
      }
    } catch (error) {
      setError((error as { response?: { data?: { message?: string } } })?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f9f9] px-4 py-10 text-sm" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Liberation Sans", sans-serif' }}>
      <Link href="/" className="mb-8 flex items-center gap-2 text-2xl"><Layers size={32} className="text-orange-500" />Stacklet</Link>
      <div className="w-full max-w-[410px] rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h1 className="mb-3 text-center text-2xl font-bold">Forgot password?</h1>
        {!done && <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); submit(); }}>
          {!sent ? <>
            <p className="text-gray-500">Get a reset code using your registered email or phone. You can request it once per UTC calendar day.</p>
            <div><label htmlFor="reset-channel" className="mb-2 block">Send code by</label>
              <select id="reset-channel" value={channel} onChange={(event) => setChannel(event.target.value)} className="w-full rounded border border-gray-300 p-2"><option value="email">Email</option><option value="phone">Phone</option></select>
            </div>
            <div><label htmlFor="reset-contact" className="mb-2 block">{channel === "email" ? "Email" : "Phone with country code"}</label>
              <input id="reset-contact" type={channel === "email" ? "email" : "tel"} required value={contact} onChange={(event) => setContact(event.target.value)} placeholder={channel === "email" ? "m@example.com" : "+919876543210"} className="w-full rounded border border-gray-300 p-2" />
            </div>
          </> : <>
            <p className="text-gray-500">Enter the code sent to {contact}. It expires in 5 minutes.</p>
            <div><label htmlFor="reset-code" className="mb-2 block">Verification code</label>
              <input id="reset-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} className="w-full rounded border border-gray-300 p-2" />
            </div>
            <div><label htmlFor="reset-password" className="mb-2 block">New password</label>
              <input id="reset-password" type="text" autoComplete="new-password" minLength={12} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded border border-gray-300 p-2" />
              <p className="mt-1 text-xs text-gray-500">At least 12 characters. Your password is visible so you can copy it.</p>
              <button type="button" onClick={generatePassword} className="mt-2 text-[#39739D] hover:underline">Generate a letters-only password</button>
            </div>
          </>}
          <button type="submit" disabled={busy} className="w-full rounded bg-[#0b5cf0] py-2 text-white disabled:opacity-50">{busy ? "Please wait..." : sent ? "Reset password" : "Send reset code"}</button>
          {sent && <button type="button" disabled={busy} onClick={() => { setSent(false); setMessage(""); setError(""); }} className="text-[#39739D] hover:underline">Change email or phone</button>}
        </form>}
        {message && <p role="status" className="mt-4 text-green-700">{message}</p>}
        {error && <p role="alert" className="mt-4 text-red-600">{error}</p>}
        <p className="mt-4 text-center"><Link href="/auth" className="text-[#39739D] hover:underline">Back to log in</Link></p>
      </div>
    </main>
  );
}
