import { useState, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Upload, FileText, CheckCircle, AlertCircle, X, Download, Zap, Users } from "lucide-react";
import MainLayout from "@/components/MainLayout";

type ImportStage = "idle" | "parsing" | "validating" | "importing" | "done" | "error";

interface ParsedRow {
  name: string;
  email?: string;
  phone?: string;
  plan?: string;
  status?: string;
  joinDate?: string;
  valid: boolean;
  error?: string;
}

function parseCSV(text: string): ParsedRow[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/['"]/g, ""));
  return lines.slice(1).map(line => {
    const values = line.split(",").map(v => v.trim().replace(/['"]/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ""; });
    const name = row["name"] ?? row["full name"] ?? row["member name"] ?? "";
    const email = row["email"] ?? row["email address"] ?? "";
    const phone = row["phone"] ?? row["mobile"] ?? row["contact"] ?? "";
    const plan = row["plan"] ?? row["membership"] ?? row["tier"] ?? "Basic";
    const status = row["status"] ?? "active";
    const joinDate = row["join date"] ?? row["joindate"] ?? row["joined"] ?? "";
    if (!name) return { name, email, phone, plan, status, joinDate, valid: false, error: "Missing name" };
    const validPlan = ["Basic","Premium","Elite"].includes(plan) ? plan : "Basic";
    const validStatus = ["active","inactive","expired"].includes(status) ? status : "active";
    return { name, email, phone, plan: validPlan, status: validStatus, joinDate, valid: true };
  }).filter(r => r.name);
}

const SAMPLE_CSV = `name,email,phone,plan,status,joinDate
Arjun Sharma,arjun@email.com,9876543210,Premium,active,2025-01-15
Priya Patel,priya@email.com,9876543211,Basic,active,2025-02-01
Rahul Kumar,rahul@email.com,9876543212,Elite,active,2025-03-10
Sneha Gupta,,9876543213,Basic,inactive,2024-12-01
Vikram Singh,vikram@email.com,,Premium,active,2025-04-05`;

export default function BulkImport() {
  const [stage, setStage] = useState<ImportStage>("idle");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [progress, setProgress] = useState(0);
  const [imported, setImported] = useState(0);
  const [errors, setErrors] = useState(0);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const upsertMutation = trpc.members.upsert.useMutation();

  const handleFile = useCallback(async (file: File) => {
    if (!file) return;
    setFileName(file.name);
    setStage("parsing");
    setProgress(10);
    try {
      const text = await file.text();
      setProgress(30);
      setStage("validating");
      const parsed = parseCSV(text);
      setRows(parsed);
      if (typeof pendo !== "undefined") {
        const validParsed = parsed.filter(r => r.valid).length;
        pendo.track("bulk_import_file_uploaded", {
          file_name: file.name,
          total_rows: parsed.length,
          valid_rows: validParsed,
          invalid_rows: parsed.length - validParsed,
        });
      }
      setProgress(60);
      setStage("validating");
      setTimeout(() => setProgress(80), 300);
      setTimeout(() => { setProgress(100); setStage("idle"); }, 600);
    } catch {
      setStage("error");
      toast.error("Failed to parse file. Please check the format.");
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleImport = async () => {
    if (!rows.length) return;
    const validRows = rows.filter(r => r.valid);
    setStage("importing");
    setImported(0);
    setErrors(0);
    let importedCount = 0;
    let errorCount = 0;
    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      try {
        await upsertMutation.mutateAsync({
          name: row.name,
          email: row.email || undefined,
          phone: row.phone || undefined,
          plan: (row.plan as "Basic" | "Premium" | "Elite") ?? "Basic",
          status: (row.status as "active" | "inactive" | "expired") ?? "active",
          joinDate: row.joinDate || undefined,
        });
        importedCount++;
        setImported(importedCount);
      } catch {
        errorCount++;
        setErrors(errorCount);
      }
      setProgress(Math.round(((i + 1) / validRows.length) * 100));
    }
    setStage("done");
    if (typeof pendo !== "undefined") {
      pendo.track("bulk_import_completed", {
        file_name: fileName,
        total_rows: rows.length,
        valid_rows: validRows.length,
        invalid_rows: rows.length - validRows.length,
        imported_count: importedCount,
        error_count: errorCount,
      });
    }
    toast.success(`Import complete! ${importedCount} members added, ${errorCount} errors.`);
  };

  const handleReset = () => {
    setStage("idle");
    setRows([]);
    setProgress(0);
    setImported(0);
    setErrors(0);
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const validCount = rows.filter(r => r.valid).length;
  const invalidCount = rows.filter(r => !r.valid).length;

  const stageLabel: Record<ImportStage, string> = {
    idle: "Ready",
    parsing: "Parsing file...",
    validating: "Validating rows...",
    importing: `Importing ${imported}/${validCount}...`,
    done: "Import complete!",
    error: "Error occurred",
  };

  const stageColor: Record<ImportStage, string> = {
    idle: "var(--emerald)",
    parsing: "#3B82F6",
    validating: "#F59E0B",
    importing: "#A855F7",
    done: "var(--emerald)",
    error: "#FF4444",
  };

  return (
    <MainLayout role="partner_admin">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.3)" }}>
            <Upload size={20} style={{ color: "#3B82F6" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold">Bulk Import Portal</h1>
            <p className="text-xs text-muted-foreground">Migrate your member database from CSV or Excel</p>
          </div>
        </div>

        {/* Sample Download */}
        <div className="fi8-card p-4 mb-4 flex items-center gap-3">
          <FileText size={16} style={{ color: "#3B82F6" }} />
          <div className="flex-1">
            <div className="text-sm font-medium">Download Sample Template</div>
            <div className="text-xs text-muted-foreground">Use this CSV format for importing members</div>
          </div>
          <button
            onClick={() => {
              const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url; a.download = "fi8ness_import_template.csv"; a.click();
              URL.revokeObjectURL(url);
              if (typeof pendo !== "undefined") {
                pendo.track("sample_template_downloaded", { file_type: "csv" });
              }
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-white/20 hover:bg-white/5 transition-colors"
          >
            <Download size={14} /> Download CSV
          </button>
        </div>

        {/* Drop Zone */}
        {stage === "idle" && rows.length === 0 && (
          <div
            className="fi8-card p-12 text-center cursor-pointer hover:border-emerald-400/40 transition-all duration-200"
            style={{ border: "2px dashed rgba(255,255,255,0.15)" }}
            onDrop={handleDrop}
            onDragOver={e => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "var(--emerald-dim)" }}>
              <Upload size={28} style={{ color: "var(--emerald)" }} />
            </div>
            <h3 className="font-semibold mb-2">Drop your CSV file here</h3>
            <p className="text-sm text-muted-foreground mb-4">or click to browse · Supports .csv and .txt</p>
            <div className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              {["name", "email", "phone", "plan", "status", "joinDate"].map(col => (
                <code key={col} className="px-2 py-0.5 rounded" style={{ background: "rgba(255,255,255,0.08)" }}>{col}</code>
              ))}
            </div>
            <input ref={fileInputRef} type="file" accept=".csv,.txt" className="hidden" onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
          </div>
        )}

        {/* Progress Bar */}
        {(stage !== "idle" || rows.length > 0) && (
          <div className="fi8-card p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: stageColor[stage] }} />
                <span className="text-sm font-medium">{stageLabel[stage]}</span>
                {fileName && <span className="text-xs text-muted-foreground">· {fileName}</span>}
              </div>
              <button onClick={handleReset} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-muted-foreground">
                <X size={14} />
              </button>
            </div>
            <div className="h-2 rounded-full mb-2" style={{ background: "rgba(255,255,255,0.08)" }}>
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${progress}%`, background: stageColor[stage] }} />
            </div>
            {rows.length > 0 && (
              <div className="flex gap-4 text-xs">
                <span className="flex items-center gap-1" style={{ color: "var(--emerald)" }}><CheckCircle size={12} /> {validCount} valid</span>
                {invalidCount > 0 && <span className="flex items-center gap-1 text-red-400"><AlertCircle size={12} /> {invalidCount} invalid</span>}
                {stage === "done" && <span className="flex items-center gap-1 text-blue-400"><Users size={12} /> {imported} imported</span>}
              </div>
            )}
          </div>
        )}

        {/* Preview Table */}
        {rows.length > 0 && stage !== "importing" && (
          <div className="fi8-card overflow-hidden mb-4">
            <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
              <h3 className="font-semibold text-sm">Preview ({rows.length} rows)</h3>
              {stage !== "done" && (
                <button onClick={handleImport} className="btn-emerald px-4 py-2 text-xs flex items-center gap-1.5">
                  <Zap size={12} /> Import {validCount} Members
                </button>
              )}
            </div>
            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/8 text-muted-foreground">
                    <th className="text-left px-4 py-2">Name</th>
                    <th className="text-left px-4 py-2 hidden sm:table-cell">Email</th>
                    <th className="text-left px-4 py-2 hidden sm:table-cell">Phone</th>
                    <th className="text-left px-4 py-2">Plan</th>
                    <th className="text-left px-4 py-2">Status</th>
                    <th className="text-left px-4 py-2">Valid</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className={`border-b border-white/5 ${!row.valid ? "opacity-60" : ""}`}>
                      <td className="px-4 py-2 font-medium">{row.name}</td>
                      <td className="px-4 py-2 text-muted-foreground hidden sm:table-cell">{row.email || "—"}</td>
                      <td className="px-4 py-2 text-muted-foreground hidden sm:table-cell">{row.phone || "—"}</td>
                      <td className="px-4 py-2"><span className="px-1.5 py-0.5 rounded text-xs" style={{ background: "rgba(0,255,102,0.1)", color: "var(--emerald)" }}>{row.plan}</span></td>
                      <td className="px-4 py-2 capitalize text-muted-foreground">{row.status}</td>
                      <td className="px-4 py-2">
                        {row.valid
                          ? <CheckCircle size={14} style={{ color: "var(--emerald)" }} />
                          : <span className="text-red-400 text-xs">{row.error}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {stage === "done" && (
          <div className="fi8-card p-6 text-center" style={{ border: "1px solid rgba(0,255,102,0.3)" }}>
            <CheckCircle size={32} className="mx-auto mb-3" style={{ color: "var(--emerald)" }} />
            <h3 className="font-bold text-lg mb-1">Import Complete!</h3>
            <p className="text-sm text-muted-foreground mb-4">{imported} members successfully added · {errors} errors</p>
            <button onClick={handleReset} className="btn-emerald px-6 py-2.5 text-sm">Import Another File</button>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
