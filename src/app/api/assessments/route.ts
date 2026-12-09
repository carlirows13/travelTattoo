import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { matchArtist } from "@/lib/matching";
import { sendAssessmentNotificationEmail } from "@/lib/email";
import type { Artist } from "@/types/database";

const assessmentSchema = z.object({
  clientName: z.string().trim().min(2, "Name is required").max(120),
  clientEmail: z.string().trim().email("Valid email is required").max(180),
  selectedStyles: z
    .array(z.string().trim().min(1))
    .min(1, "Select at least one tattoo style")
    .max(5),
  placement: z.string().trim().min(2, "Placement is required").max(120),
  sizeEstimate: z.string().trim().min(2, "Size estimate is required").max(80),
  ideaDescription: z
    .string()
    .trim()
    .min(10, "Please describe your tattoo idea (at least 10 characters)")
    .max(3000),
});

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_FILES = 4;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const stylesRaw = formData.get("selectedStyles");
    let selectedStyles: string[] = [];
    if (typeof stylesRaw === "string") {
      try {
        const parsedJson = JSON.parse(stylesRaw);
        if (Array.isArray(parsedJson)) {
          selectedStyles = parsedJson.map(String);
        }
      } catch {
        selectedStyles = stylesRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }

    const parsed = assessmentSchema.safeParse({
      clientName: formData.get("clientName"),
      clientEmail: formData.get("clientEmail"),
      selectedStyles,
      placement: formData.get("placement"),
      sizeEstimate: formData.get("sizeEstimate"),
      ideaDescription: formData.get("ideaDescription"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your assessment details.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const files = formData
      .getAll("references")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `You may upload at most ${MAX_FILES} reference images.` },
        { status: 400 }
      );
    }

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `Unsupported file type (${file.type}). Use JPG, PNG, or WebP.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: `File "${file.name}" exceeds the 5MB limit.` },
          { status: 400 }
        );
      }
    }

    const supabase = createAdminSupabaseClient();
    const { data: artists, error: artistsError } = await supabase
      .from("artists")
      .select("*")
      .eq("is_active", true)
      .order("display_order");

    if (artistsError || !artists || artists.length === 0) {
      return NextResponse.json(
        { error: "No active artists found for matching." },
        { status: 500 }
      );
    }

    const match = matchArtist(artists as Artist[], {
      selectedStyles: parsed.data.selectedStyles,
      placement: parsed.data.placement,
      sizeEstimate: parsed.data.sizeEstimate,
    });

    const assessmentId = crypto.randomUUID();
    const uploadedPaths: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext =
        file.type === "image/png"
          ? "png"
          : file.type === "image/webp"
            ? "webp"
            : "jpg";
      const safeName = `${assessmentId}/${Date.now()}-${i}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadErr } = await supabase.storage
        .from("assessment-references")
        .upload(safeName, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadErr) {
        console.error("[Assessment upload]", uploadErr);
        return NextResponse.json(
          { error: "Failed to upload reference image. Please try again." },
          { status: 500 }
        );
      }
      uploadedPaths.push(safeName);
    }

    const { error: insertError } = await supabase.from("assessments").insert({
      id: assessmentId,
      client_name: parsed.data.clientName,
      client_email: parsed.data.clientEmail,
      selected_styles: parsed.data.selectedStyles,
      placement: parsed.data.placement,
      size_estimate: parsed.data.sizeEstimate,
      idea_description: parsed.data.ideaDescription,
      reference_image_paths: uploadedPaths,
      matched_artist_id: match.matchedArtist.id,
      status: "NEW",
    });

    if (insertError) {
      console.error("[Assessment insert]", insertError);
      return NextResponse.json(
        { error: "Unable to save assessment." },
        { status: 500 }
      );
    }

    await sendAssessmentNotificationEmail({
      assessmentId,
      clientName: parsed.data.clientName,
      clientEmail: parsed.data.clientEmail,
      selectedStyles: parsed.data.selectedStyles,
      placement: parsed.data.placement,
      sizeEstimate: parsed.data.sizeEstimate,
      ideaDescription: parsed.data.ideaDescription,
      matchedArtistName: match.matchedArtist.name,
      referenceImageCount: uploadedPaths.length,
    });

    return NextResponse.json({
      assessmentId,
      matchedArtist: match.matchedArtist,
      matchReason: match.matchReason,
    });
  } catch (err) {
    console.error("[POST /api/assessments]", err);
    return NextResponse.json(
      { error: "Unable to complete artist assessment." },
      { status: 500 }
    );
  }
}
