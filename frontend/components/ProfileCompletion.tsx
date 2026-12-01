"use client";

import { useEffect, useState } from "react";
import axiosInstance from "@/lib/axiosinstance";

interface Account {
  name?: string;
  about?: string;
  tags?: string[];
  emailVerified?: boolean;
  phoneVerified?: boolean;
  profileBonusAwarded?: boolean;
}

export default function ProfileCompletion() {
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    axiosInstance.get<{ data: Account }>("/user/me")
      .then((res) => { if (active) setAccount(res.data.data); })
      .catch(() => { if (active) setError("Could not load profile completion. Please reload."); });
    return () => { active = false; };
  }, []);

  const items = [
    { label: "Display name", done: Boolean(account?.name?.trim()) },
    { label: "About me", done: Boolean(account?.about?.trim()) },
    { label: "At least one skill", done: Boolean(account?.tags?.some((tag) => tag.trim())) },
    { label: "Verified email", done: Boolean(account?.emailVerified) },
    { label: "Verified phone", done: Boolean(account?.phoneVerified) },
  ];

  return (
    <section className="mt-8 rounded-md border border-gray-200 p-4 text-sm">
      <h2 className="mb-2 text-lg">Complete your profile</h2>
      {error ? <p role="alert" className="text-red-600">{error}</p> : !account ? <p className="text-gray-500">Loading...</p> : <>
        <p className="mb-3 text-gray-500">{account.profileBonusAwarded ? "You earned the one-time +10 reputation bonus." : "Complete all five items to earn +10 reputation once."}</p>
        <ul className="space-y-2">
          {items.map((item) => <li key={item.label} className={item.done ? "text-green-700" : "text-gray-500"}>
            <span aria-hidden="true">{item.done ? "✓" : "○"}</span> {item.label}<span className="sr-only">{item.done ? ": Complete" : ": Incomplete"}</span>
          </li>)}
        </ul>
      </>}
    </section>
  );
}
