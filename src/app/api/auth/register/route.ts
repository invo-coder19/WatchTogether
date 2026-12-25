import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    if (!checkRateLimit(`reg:${ip}`, 15, 60_000)) {
      return NextResponse.json({ error: "Too many attempts. Please wait a moment." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const username = parsed.data.username.toLowerCase().trim();

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: existing.email === email ? "Email is already registered" : "Username is already taken" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        username,
        name: parsed.data.name.trim(),
        passwordHash,
        theme: "dark",
        preferences: {
          create: {
            favoriteGenres: JSON.stringify(["Sci-Fi", "Thriller", "Comedy"]),
            preferredTypes: JSON.stringify(["MOVIE", "TV", "ANIME", "DOCUMENTARY"]),
            availabilityDays: JSON.stringify(["Fri", "Sat", "Sun"]),
          },
        },
      },
      select: { id: true, email: true, username: true, name: true, avatarUrl: true, theme: true },
    });

    await setSessionCookie({ userId: user.id, email: user.email, username: user.username });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}
