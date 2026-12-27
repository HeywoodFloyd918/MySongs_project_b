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
  { id: 1, name: "Creep", artist: "Radiohead", refs: { youtube: "XFkzRNyygfk", spotify: "70LcF31zb1H0PyJoS1Sx1r" } },
  { id: 2, name: "Smells Like Teen Spirit", artist: "Nirvana", refs: { youtube: "hTWKbfoikeg", spotify: "4CeeEOM32jQcH3eN9Q2dGj" } },
  { id: 3, name: "Jeremy", artist: "Pearl Jam", refs: { youtube: "TuDagizDeyU", spotify: "62nQ8UZVqR2RMvkJHkcO2o" } },
  { id: 4, name: "Enter Sandman", artist: "Metallica", refs: { youtube: "CD-E-LDc384", spotify: "3DwQ7AH3xGD9h65ezslm6q" } },
  { id: 5, name: "Everlong", artist: "Foo Fighters", refs: { youtube: "eBG7P-K-r1Y", spotify: "5UWwZ5lm5PKu6eKsHAGxOk" } },
  { id: 6, name: "No One Knows", artist: "Queens of the Stone Age", refs: { youtube: "s88r_q7oufE", spotify: "6y20BV5L33R8YXM0YuI38N" } },
  { id: 7, name: "Hysteria", artist: "Muse", refs: { youtube: "3dm_5qWWDV8", spotify: "0knbMPVHpFbsx38pLoYSRs" } },
  { id: 8, name: "Seven Nation Army", artist: "The White Stripes", refs: { youtube: "0J2QdDbelmY", spotify: "3dPQuX8Gs42Y7b454ybpMR" } },
  { id: 9, name: "Last Nite", artist: "The Strokes", refs: { youtube: "TOypSnKFHrE", spotify: "7kzKAuUzOITUauHAhoMoxA" } },
  { id: 10, name: "Stairway to Heaven", artist: "Led Zeppelin", refs: { youtube: "QkF3oxziUI4", spotify: "5CQ30WqJwcep0pYcV4AMNc" } },
  { id: 11, name: "Comfortably Numb", artist: "Pink Floyd", refs: { youtube: "_FrOQC-zEog", spotify: "5HNCy40Ni5BZJFw1TKzRsC" } },
  { id: 12, name: "Come Together", artist: "The Beatles", refs: { youtube: "45cYwDMibGo", spotify: "2EqlS6tkEnglzr7tkKAAYD" } },
  { id: 13, name: "Let It Happen", artist: "Tame Impala", refs: { youtube: "pFptt7Cargc", spotify: "2X485T9Z5Ly0xyaghN73ed" } },
  { id: 14, name: "Holocene", artist: "Bon Iver", refs: { youtube: "TWcyIpul8OE", spotify: "35KiiILklye1JRRctaLUb4" } },
  { id: 15, name: "Dog Days Are Over", artist: "Florence + The Machine", refs: { youtube: "iWOyfLBYtuU", spotify: "456WNXWhDwYOSf5SpTuqxd" } },
  { id: 16, name: "Take Me to Church", artist: "Hozier", refs: { youtube: "PVjiKRfKpPI", spotify: "3dYD57lRAUcMHufyqn9GcI" } },
  { id: 17, name: "Breezeblocks", artist: "alt-J", refs: { youtube: "rVeMiVU77wo", spotify: "1ZLroqJA8qoS5QEeCo0fA7" } },
  { id: 18, name: "Heat Waves", artist: "Glass Animals", refs: { youtube: "mRD0-GxqHVo", spotify: "3USxtqRwSYz57Ewm6wWRMp" } },
  { id: 19, name: "Lonely Boy", artist: "The Black Keys", refs: { youtube: "a_426RiwST8", spotify: "5G1sTBGbZT5o4PNRc75RKI" } },
  { id: 20, name: "Sweater Weather", artist: "The Neighbourhood", refs: { youtube: "GCdwKhTtNNw", spotify: "2QjOHCTQ1Jl3zawyYOpxh6" } },
  { id: 21, name: "Pumped Up Kicks", artist: "Foster the People", refs: { youtube: "SDTZ7iX4vTQ", spotify: "7w87IxuO7BDcJ3YUqCyMTT" } },
  { id: 22, name: "Kids", artist: "MGMT", refs: { youtube: "fe4EK4HSPkI", spotify: "1jJci4qxiYcOHhQR247rEU" } },
  { id: 23, name: "Walking on a Dream", artist: "Empire of the Sun", refs: { youtube: "eimgRedLkkU", spotify: "5r5cp9IpziiIsR6b93vcnQ" } },
  { id: 24, name: "1901", artist: "Phoenix", refs: { youtube: "36_4xjLFjM0", spotify: "68hYdj3GepWm2R202KhJT7" } },
  { id: 25, name: "What You Know", artist: "Two Door Cinema Club", refs: { youtube: "YXwYJyrKK5A", spotify: "4JHg4nNYUJQ5HULcCmI18R" } },
  { id: 26, name: "A-Punk", artist: "Vampire Weekend", refs: { youtube: "_XC2mqcMMGQ", spotify: "2DrGEaqoruCSn0FffWCf5O" } },
  { id: 27, name: "Ain't No Rest for the Wicked", artist: "Cage the Elephant", refs: { youtube: "HKtsdZs9LJo", spotify: "3Pzh926pXggbMe2ZpXyMV7" } },
  { id: 28, name: "Evil", artist: "Interpol", refs: { youtube: "dkpgz3uQ58U", spotify: "4absiGHMelB8eH976ytjBj" } },
  { id: 29, name: "Just Like Heaven", artist: "The Cure", refs: { youtube: "n3nPiBai66M", spotify: "0lNudhCTfcGBQVvSO22g4r" } },
  { id: 30, name: "Love Will Tear Us Apart", artist: "Joy Division", refs: { youtube: "674KGKRQBPE", spotify: "2JO3HwMRPeya8bXbtbyPcf" } },
  { id: 31, name: "Blue Monday", artist: "New Order", refs: { youtube: "9GMjH1nR0ds", spotify: "6hHc7Pks7wtBIW8Z6A0iFq" } },
  { id: 32, name: "Enjoy the Silence", artist: "Depeche Mode", refs: { youtube: "aGSKrC7dGcY", spotify: "6WK9dVrRABMkUXFLNlgWFh" } },
  { id: 33, name: "How Soon Is Now?", artist: "The Smiths", refs: { youtube: "hnpILIIo9ek", spotify: "1YrnDTqvcnUKxAIeXyaEmU" } },
  { id: 34, name: "Where Is My Mind?", artist: "Pixies", refs: { youtube: "OJ62RzJkYUo", spotify: "0KzAbK6nItSqNh8q70tb0K" } },
  { id: 35, name: "Teen Age Riot", artist: "Sonic Youth", refs: { youtube: "10rLJjBLQZ8", spotify: "0WIbzDVEpmOyBnqqdtqIL9" } },
  { id: 36, name: "Feel the Pain", artist: "Dinosaur Jr.", refs: { youtube: "JXkN3nJyWEA", spotify: "6xUMt58RCX98m7g0KcMwAS" } },
  { id: 37, name: "Only Shallow", artist: "My Bloody Valentine", refs: { youtube: "FyYMzEplnfU", spotify: "5JRCyy3rgiYPo1hyrFPEcR" } },
  { id: 38, name: "Alison", artist: "Slowdive", refs: { youtube: "Ak43tAU5QuA", spotify: "33HRECrmuelZxOpid6XTNX" } },
  { id: 39, name: "Bitter Sweet Symphony", artist: "The Verve", refs: { youtube: "1lyu1KKwC74", spotify: "57iDDD9N9tTWe75x6qhStw" } },
  { id: 40, name: "Wonderwall", artist: "Oasis", refs: { youtube: "bx1Bh8ZvH84", spotify: "41tTCXOzxSWAoVrfeIIh8x" } },
  { id: 41, name: "Song 2", artist: "Blur", refs: { youtube: "SSbBvKaM6sk", spotify: "3GfOAdcoc3X5GPiiXmpBjK" } },
  { id: 42, name: "Feel Good Inc.", artist: "Gorillaz", refs: { youtube: "HyHNuVaZJ-k", spotify: "0d28khcov6AiegSCpG5TuT" } },
  { id: 43, name: "Around the World", artist: "Daft Punk", refs: { youtube: "K0HSD_i2DvA", spotify: "1pKYYY0dkg23sQQXi0Q5zN" } },
  { id: 44, name: "Teardrop", artist: "Massive Attack", refs: { youtube: "he0nEy-B2_o", spotify: "2lNjU5Rb32VVpGYZezlOhx" } },
  { id: 45, name: "Glory Box", artist: "Portishead", refs: { youtube: "4qQyUi4zfDs", spotify: "3Ty7OTBNSigGEpeW2PqcsC" } },
  { id: 46, name: "Hyperballad", artist: "Björk", refs: { youtube: "-SDWFvsN2lw", spotify: "0OF0036KSQKOPNAyaVjHQz" } },
  { id: 47, name: "Hoppípolla", artist: "Sigur Rós", refs: { youtube: "L2eURgrgtiY", spotify: "0K8Im45tC51Us5ZxzZSvW3" } },
  { id: 48, name: "Paranoid Android", artist: "Radiohead", refs: { youtube: "Lt8AfIeJOxw", spotify: "6LgJvl0Xdtc73RJ1mmpotq" } },
  { id: 49, name: "Karma Police", artist: "Radiohead", refs: { youtube: "4IJI6soiQhI", spotify: "63OQupATfueTdZMWTxW03A" } },
  { id: 50, name: "No Rain", artist: "Blind Melon", refs: { youtube: "3qVPNONdF58", spotify: "6txWz9UapYHVxEd7dDIHXT" } },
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
  // На публичном сервере пароль админа задаётся через env, чтобы его не знали все,
  // кто видел README. Демо-пользователь остаётся с известным паролем — для проверяющих
  const adminPlainPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin12345";
  const userPlainPassword = process.env.SEED_USER_PASSWORD ?? "user12345";
  const adminPassword = await bcrypt.hash(adminPlainPassword, env.BCRYPT_SALT_ROUNDS);
  const userPassword = await bcrypt.hash(userPlainPassword, env.BCRYPT_SALT_ROUNDS);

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
  console.log(`✅ admin@example.com / ${process.env.SEED_ADMIN_PASSWORD ? "<from SEED_ADMIN_PASSWORD>" : adminPlainPassword}  (ADMIN)`);
  console.log(`✅ user@example.com  / ${process.env.SEED_USER_PASSWORD ? "<from SEED_USER_PASSWORD>" : userPlainPassword}   (USER)`);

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