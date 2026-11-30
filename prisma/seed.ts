import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import { env } from "../src/config/env";

const prisma = new PrismaClient();

type SeedSong = {
  id: number;
  name: string;
  artist: string;
  refs: { youtube: string; spotify: string };
};

const songs: SeedSong[] = [
  // ⬇️ ВСТАВЬТЕ ВАШИ 50 ПЕСЕН (без изменений) — они у вас уже есть
  // { id: 1, name: "Creep", artist: "Radiohead", refs: { ... } },
  // ...
];

async function main() {
  console.log("🌱 Seeding songs...");
  for (const song of songs) {
    await prisma.song.upsert({
      where: { id: song.id },
      update: {},
      create: {
        id: song.id,
        name: song.name,
        artist: song.artist,
        youtube: song.refs.youtube || null,
        spotify: song.refs.spotify || null,
      },
    });
  }
  console.log(`✅ Seeded ${songs.length} songs`);

  console.log("🌱 Seeding users...");
  const adminPassword = await bcrypt.hash("admin12345", env.BCRYPT_SALT_ROUNDS);
  const userPassword = await bcrypt.hash("user12345", env.BCRYPT_SALT_ROUNDS);

  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash: adminPassword,
      role: Role.ADMIN,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: "user@example.com" },
    update: {},
    create: {
      email: "user@example.com",
      passwordHash: userPassword,
      role: Role.USER,
    },
  });
  console.log("✅ admin@example.com / admin12345  (ADMIN)");
  console.log("✅ user@example.com  / user12345   (USER)");

  console.log("🌱 Seeding playlist 'summer vibe'...");
  await prisma.playlist.upsert({
    where: { name_ownerId: { name: "summer vibe", ownerId: user.id } },
    update: {},
    create: {
      name: "summer vibe",
      color: "48, 213, 200",
      ownerId: user.id,
      songs: {
        create: [{ songId: 31 }, { songId: 32 }, { songId: 33 }],
      },
    },
  });
  console.log("✅ Playlist 'summer vibe' (owner: user@example.com)");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });