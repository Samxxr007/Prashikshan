import { describe, expect, it } from "vitest";
import {
  detectResumeMagicType,
  validateResumeFile,
  MAX_RESUME_SIZE_BYTES,
} from "../../src/middleware/uploadResume.js";
import {
  sanitizeResumeFilename,
  buildContentDisposition,
} from "../../src/services/resumeService.js";
import {
  uuidv5,
  PRASHIKSHAN_V1_NAMESPACE,
} from "../../src/utils/uuid.js";
import {
  deterministicUserId,
  deterministicOpportunityId,
} from "../../src/scripts/migrateV1ToV2.js";

const PDF_BYTES = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF", "utf8");
const DOCX_BYTES = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from("PKZIP-DOCX-CONTENT", "utf8"),
]);
const PE_EXE_BYTES = Buffer.concat([
  Buffer.from([0x4d, 0x5a, 0x90, 0x00]),
  Buffer.from("MZ-SPOOFED-EXECUTABLE", "utf8"),
]);
const ELF_BYTES = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01, 0x00]);

const PDF_MIME = "application/pdf";
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function runValidateMiddleware(file) {
  return new Promise((resolve) => {
    const req = { file };
    validateResumeFile(req, {}, (err) => {
      resolve({ err, validatedResume: req.validatedResume });
    });
  });
}

describe("Resume magic-byte validation", () => {
  it("accepts valid PDF magic bytes with .pdf extension", () => {
    expect(detectResumeMagicType(PDF_BYTES, "resume.pdf", PDF_MIME)).toEqual({
      mimeType: PDF_MIME,
      extension: "pdf",
    });
    expect(
      detectResumeMagicType(PDF_BYTES, "Resume.PDF", "application/octet-stream")
    ).toEqual({
      mimeType: PDF_MIME,
      extension: "pdf",
    });
  });

  it("accepts valid DOCX (ZIP) magic bytes with .docx extension", () => {
    expect(detectResumeMagicType(DOCX_BYTES, "cv.docx", DOCX_MIME)).toEqual({
      mimeType: DOCX_MIME,
      extension: "docx",
    });
    expect(
      detectResumeMagicType(DOCX_BYTES, "CV.DOCX", "application/octet-stream")
    ).toEqual({
      mimeType: DOCX_MIME,
      extension: "docx",
    });
  });

  it.each([
    ["Windows PE executable disguised as PDF", PE_EXE_BYTES, "resume.pdf", PDF_MIME],
    ["ELF binary disguised as DOCX", ELF_BYTES, "resume.docx", DOCX_MIME],
    ["Plain text disguised as PDF", Buffer.from("Not a PDF file"), "fake.pdf", PDF_MIME],
    ["PDF magic bytes with .exe extension", PDF_BYTES, "malware.exe", PDF_MIME],
    ["PDF magic bytes with text/plain MIME", PDF_BYTES, "resume.pdf", "text/plain"],
    ["ZIP magic bytes with .zip extension and application/zip MIME", DOCX_BYTES, "archive.zip", "application/zip"],
    ["Too short buffer", Buffer.from("%PDF"), "short.pdf", PDF_MIME],
    ["Non-buffer input", null, "null.pdf", PDF_MIME],
  ])("rejects invalid or spoofed file: %s", (_label, buffer, name, mime) => {
    expect(detectResumeMagicType(buffer, name, mime)).toBeNull();
  });

  it("validateResumeFile middleware attaches validatedResume for valid PDF and rejects spoofed/oversized files", async () => {
    const ok = await runValidateMiddleware({
      buffer: PDF_BYTES,
      originalname: "alice_cv.pdf",
      mimetype: PDF_MIME,
      size: PDF_BYTES.length,
    });
    expect(ok.err).toBeUndefined();
    expect(ok.validatedResume).toMatchObject({
      originalName: "alice_cv.pdf",
      mimeType: PDF_MIME,
      extension: "pdf",
      sizeBytes: PDF_BYTES.length,
    });

    const missing = await runValidateMiddleware(undefined);
    expect(missing.err.statusCode).toBe(400);
    expect(missing.err.code).toBe("RESUME_REQUIRED");

    const spoofed = await runValidateMiddleware({
      buffer: PE_EXE_BYTES,
      originalname: "resume.pdf",
      mimetype: PDF_MIME,
      size: PE_EXE_BYTES.length,
    });
    expect(spoofed.err.statusCode).toBe(400);
    expect(spoofed.err.code).toBe("INVALID_FILE_TYPE");

    const oversized = await runValidateMiddleware({
      buffer: PDF_BYTES,
      originalname: "huge.pdf",
      mimetype: PDF_MIME,
      size: MAX_RESUME_SIZE_BYTES + 1,
    });
    expect(oversized.err.statusCode).toBe(413);
    expect(oversized.err.code).toBe("FILE_TOO_LARGE");
  });
});

describe("Resume filename sanitization & Content-Disposition", () => {
  it("strips control characters, CR/LF, quotes, semicolons, and path separators", () => {
    const { safeName, asciiFallback } = sanitizeResumeFilename(
      "../../evil\r\n;\"name\\path\x00.pdf"
    );
    expect(safeName).not.toMatch(/[\r\n/\\";]/);
    expect(safeName.includes("\0")).toBe(false);
    expect(asciiFallback).not.toMatch(/[\r\n/\\";]/);
    expect(asciiFallback.includes("\0")).toBe(false);
    expect(safeName).toContain(".pdf");
  });

  it("falls back to default filename when input is empty or only control chars", () => {
    expect(sanitizeResumeFilename("\r\n\t", "docx")).toEqual({
      safeName: "resume.docx",
      asciiFallback: "resume.docx",
    });
  });

  it("truncates filenames to 120 characters and builds safe RFC 5987 Content-Disposition", () => {
    const longName = `${"a".repeat(150)}.pdf`;
    const { safeName } = sanitizeResumeFilename(longName);
    expect(safeName.length).toBeLessThanOrEqual(120);

    const header = buildContentDisposition('résumé "final"\r\n.pdf');
    expect(header.startsWith('attachment; filename="')).toBe(true);
    expect(header).toContain("filename*=UTF-8''");
    expect(header).not.toMatch(/[\r\n]/);
    expect(header).toContain("r_sum_");
  });
});

describe("uuidv5 determinism", () => {
  const UUID_V5_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  it("produces deterministic RFC 4122 v5 UUIDs for identical namespace + name", () => {
    const a = uuidv5(PRASHIKSHAN_V1_NAMESPACE, "user:alice@example.com");
    const b = uuidv5(PRASHIKSHAN_V1_NAMESPACE, "user:alice@example.com");
    const c = uuidv5(PRASHIKSHAN_V1_NAMESPACE, "user:bob@example.com");

    expect(a).toMatch(UUID_V5_REGEX);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("deterministicUserId normalizes email case/whitespace and preserves existing UUIDs", () => {
    const id1 = deterministicUserId("  Alice.Student@College.EDU ");
    const id2 = deterministicUserId("alice.student@college.edu");
    expect(id1).toBe(id2);
    expect(id1).toMatch(UUID_V5_REGEX);

    const existingUuid = "11111111-2222-4333-8444-555555555555";
    expect(deterministicUserId(existingUuid)).toBe(existingUuid);
  });

  it("deterministicOpportunityId hashes legacy project IDs consistently and preserves UUIDs", () => {
    const opp1 = deterministicOpportunityId("legacy-project-42");
    const opp2 = deterministicOpportunityId("legacy-project-42");
    const opp3 = deterministicOpportunityId("legacy-project-43");
    expect(opp1).toBe(opp2);
    expect(opp1).not.toBe(opp3);
    expect(opp1).toMatch(UUID_V5_REGEX);

    const existingUuid = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
    expect(deterministicOpportunityId(existingUuid)).toBe(existingUuid);
  });

  it("throws when given an invalid UUID namespace", () => {
    expect(() => uuidv5("not-a-uuid", "name")).toThrow(/Invalid UUID namespace/);
  });
});
