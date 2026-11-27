"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { QuestionCard, type Question } from "@/components/layout/Questions";

export default function BookmarksPage() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");

  useEffect(() => {
    if (!user?._id) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axiosInstance.get<{ data: Question[] }>("/question/bookmarks");
        if (active) setQuestions(res.data.data);
      } catch {
        if (active) setError("Could not load bookmarks. Please reload and try again.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [user?._id]);

  async function remove(id: string) {
    setRemoving(id);
    setError("");
    try {
      await axiosInstance.patch(`/question/bookmark/${id}`, { saved: false });
      setQuestions((items) => items.filter((item) => item._id !== id));
    } catch {
      setError("Could not remove bookmark. Please try again.");
    } finally {
      setRemoving("");
    }
  }

  return (
    <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Liberation Sans", sans-serif' }}>
      <h1 className="mb-5 text-2xl">Bookmarks</h1>
      {!user ? <p className="text-sm text-gray-500"><Link href="/auth" className="text-[#0074CC]">Log in</Link> to view your saved questions.</p> : <>
        {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
        {loading ? <p className="text-sm text-gray-500">Loading bookmarks...</p> : <>
          {!error && questions.length === 0 && <p className="text-sm text-gray-500">No bookmarks yet. Save a question using its bookmark icon.</p>}
          {questions.map((question) => <div key={question._id}>
            <QuestionCard question={question} />
            <button type="button" disabled={Boolean(removing)} onClick={() => remove(question._id)} className="my-2 text-xs text-gray-500 hover:text-red-600 disabled:opacity-50">
              {removing === question._id ? "Removing..." : "Remove bookmark"}
            </button>
          </div>)}
        </>}
      </>}
    </div>
  );
}
