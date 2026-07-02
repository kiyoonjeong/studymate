"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { studyPlansApi, checklistApi, materialsApi, examsApi } from "@/lib/api/client";
import type { StudyPlan, ChecklistItem, StudyMaterial } from "@/lib/types";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";

export default function StudyPlanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItemTitle, setNewItemTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [materials, setMaterials] = useState<Record<string, StudyMaterial[]>>({});
  const [newMaterial, setNewMaterial] = useState<Record<string, string>>({});
  const [addingMaterial, setAddingMaterial] = useState<string | null>(null);
  const [generatingExam, setGeneratingExam] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      studyPlansApi.get(id),
      checklistApi.list(id),
    ]).then(([planData, itemsData]) => {
      setPlan(planData);
      setItems(itemsData);
    }).finally(() => setLoading(false));
  }, [id]);

  async function addItem() {
    if (!newItemTitle.trim()) return;
    setAdding(true);
    try {
      const item = await checklistApi.create(id, { title: newItemTitle.trim() });
      setItems((prev) => [...prev, item]);
      setNewItemTitle("");
    } finally {
      setAdding(false);
    }
  }

  async function completeItem(itemId: string) {
    const item = await checklistApi.complete(id, itemId);
    setItems((prev) => prev.map((i) => (i.id === itemId ? item : i)));
  }

  async function deleteItem(itemId: string) {
    await checklistApi.delete(id, itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
  }

  async function toggleExpand(itemId: string) {
    if (expandedItem === itemId) {
      setExpandedItem(null);
      return;
    }
    setExpandedItem(itemId);
    if (!materials[itemId]) {
      const mats = await materialsApi.list(itemId);
      setMaterials((prev) => ({ ...prev, [itemId]: mats }));
    }
  }

  async function addMaterial(itemId: string) {
    const content = newMaterial[itemId]?.trim();
    if (!content) return;
    setAddingMaterial(itemId);
    try {
      const mat = await materialsApi.add(itemId, { content });
      setMaterials((prev) => ({ ...prev, [itemId]: [...(prev[itemId] ?? []), mat] }));
      setNewMaterial((prev) => ({ ...prev, [itemId]: "" }));
      // Mark item as having material
      setItems((prev) => prev.map((i) => i.id === itemId ? { ...i, has_material: true } : i));
    } finally {
      setAddingMaterial(null);
    }
  }

  async function deleteMaterial(itemId: string, materialId: string) {
    await materialsApi.delete(itemId, materialId);
    const remaining = (materials[itemId] ?? []).filter((m) => m.id !== materialId);
    setMaterials((prev) => ({ ...prev, [itemId]: remaining }));
    if (remaining.length === 0) {
      setItems((prev) => prev.map((i) => i.id === itemId ? { ...i, has_material: false } : i));
    }
  }

  async function generateQuiz(itemId: string) {
    setGeneratingExam(itemId);
    try {
      const exam = await examsApi.generate({
        checklist_item_id: itemId,
        exam_type: "short_quiz",
        difficulty: plan?.difficulty ?? "medium",
      });
      router.push(`/exam/${exam.id}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to generate quiz");
    } finally {
      setGeneratingExam(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!plan) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Plan not found.</div>;
  }

  const difficultyColors: Record<string, string> = {
    easy: "bg-green-100 text-green-700",
    medium: "bg-yellow-100 text-yellow-700",
    hard: "bg-red-100 text-red-700",
  };

  const completedCount = items.filter((i) => i.is_completed).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link href="/study-plans" className="text-gray-400 hover:text-gray-600">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Brain className="w-5 h-5 text-blue-600" />
          <span className="font-semibold text-gray-900 truncate">{plan.title}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Plan header */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-900">{plan.title}</h1>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColors[plan.difficulty]}`}>
                  {plan.difficulty}
                </span>
              </div>
              <p className="text-gray-500 mt-1">{plan.subject}</p>
              <p className="text-xs text-gray-400 mt-1">Created {format(new Date(plan.created_at), "MMM d, yyyy")}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-bold text-2xl text-gray-900">{completedCount}/{items.length}</p>
              <p className="text-xs text-gray-400">items done</p>
            </div>
          </div>

          {plan.goal && (
            <div className="mt-4 flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
              <Target className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-800">{plan.goal}</p>
            </div>
          )}

          {items.length > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Progress</span>
                <span>{Math.round((completedCount / items.length) * 100)}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{ width: `${(completedCount / items.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Checklist */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
            <CheckSquare className="w-4 h-4 text-blue-600" />
            Checklist
          </h2>

          {/* Add item */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="Add checklist item..."
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addItem()}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={addItem}
              disabled={adding || !newItemTitle.trim()}
              className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
              No checklist items yet.
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.id} className="border border-gray-100 rounded-lg overflow-hidden">
                  {/* Item row */}
                  <div className={`flex items-center gap-3 p-3 ${item.is_completed ? "bg-green-50" : item.has_material ? "bg-blue-50" : "bg-gray-50"}`}>
                    <button
                      onClick={() => !item.is_completed && completeItem(item.id)}
                      disabled={item.is_completed}
                      className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                        item.is_completed ? "bg-green-500 border-green-500" : "border-gray-300 hover:border-blue-400"
                      }`}
                    >
                      {item.is_completed && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${item.is_completed ? "line-through text-gray-400" : "text-gray-900"}`}>
                        {item.title}
                      </p>
                    </div>

                    {item.has_material && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                        <FileText className="w-3 h-3" /> material
                      </span>
                    )}

                    <button
                      onClick={() => toggleExpand(item.id)}
                      className="text-gray-400 hover:text-gray-600 p-1"
                    >
                      {expandedItem === item.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    <button onClick={() => deleteItem(item.id)} className="text-gray-300 hover:text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Expanded: materials + quiz */}
                  {expandedItem === item.id && (
                    <div className="p-4 border-t border-gray-100 space-y-3">
                      {/* Existing materials */}
                      {(materials[item.id] ?? []).map((mat) => (
                        <div key={mat.id} className="flex items-start gap-2 text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                          <FileText className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                          <p className="flex-1 whitespace-pre-wrap text-xs">{mat.content.slice(0, 200)}{mat.content.length > 200 ? "…" : ""}</p>
                          <button onClick={() => deleteMaterial(item.id, mat.id)} className="text-gray-300 hover:text-red-400 flex-shrink-0">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}

                      {/* Add material */}
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          placeholder="Paste study notes or material here... (optional)"
                          value={newMaterial[item.id] ?? ""}
                          onChange={(e) => setNewMaterial((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => addMaterial(item.id)}
                            disabled={addingMaterial === item.id || !newMaterial[item.id]?.trim()}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-700 text-white text-xs rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50"
                          >
                            {addingMaterial === item.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                            Save material
                          </button>

                          {item.has_material && (
                            <button
                              onClick={() => generateQuiz(item.id)}
                              disabled={generatingExam === item.id}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                            >
                              {generatingExam === item.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                              {generatingExam === item.id ? "Generating..." : "Quick Quiz"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
