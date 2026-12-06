import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is missing in .env");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

interface SeedBudgetItem {
  id: string;
  name: string;
  quantityNote?: string;
  estimatedAmount: number;
  isBundledInCategory?: boolean;
  isPriceTbd?: boolean;
}

interface SeedBudgetCategory {
  id: string;
  name: string;
  sortOrder: number;
  allocatedAmount: number;
  notes?: string;
  items: SeedBudgetItem[];
}

async function main() {
  const adminInitialPassword = process.env.SEED_ADMIN_PASSWORD ?? "MbiineAdmin#2026";
  const elderInitialPassword = process.env.SEED_ELDER_PASSWORD ?? "MbiineElder#2026";
  const memberInitialPassword = process.env.SEED_MEMBER_PASSWORD ?? "MbiineMember#2026";

  const adminPasswordHash = await bcrypt.hash(adminInitialPassword, 10);
  const elderPasswordHash = await bcrypt.hash(elderInitialPassword, 10);
  const memberPasswordHash = await bcrypt.hash(memberInitialPassword, 10);

  // 1. Default ThemeConfig (Cyan, White, Gold + Dark/Light mode)
  await prisma.themeConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "MBIINE",
      primaryColor: "#06b6d4",
      secondaryColor: "#f8fafc",
      accentColor: "#eab308",
      darkSurfaceColor: "#07131a",
      lightSurfaceColor: "#ffffff",
      defaultMode: "dark",
      allowUserModeSwitch: true,
    },
  });

  // 2. Root Ancestor & Initial Family Members
  const grandfatherMbiine = await prisma.member.upsert({
    where: { id: "mbiine-family-original-01-2026" },
    update: {
      fullName: "Pio Mbiine",
      isRootAncestor: true,
      generation: 0,
      branchOrder: 1,
      verifiedByElder: true,
    },
    create: {
      id: "mbiine-family-original-01-2026",
      fullName: "Pio Mbiine",
      gender: "MALE",
      isLiving: false,
      isRootAncestor: true,
      generation: 0,
      branchOrder: 1,
      bio: "Root ancestor of the Mbiine family lineage.",
      verifiedByElder: true,
    },
  });

  const elderOneMember = await prisma.member.upsert({
    where: { id: "member-elder-one" },
    update: {
      fullName: "Mbiine N Charles",
      generation: 1,
      branchOrder: 1,
      verifiedByElder: true,
    },
    create: {
      id: "member-elder-one",
      fullName: "Mbiine N Charles",
      gender: "MALE",
      isLiving: true,
      isRootAncestor: false,
      generation: 1,
      branchOrder: 1,
      bio: "Family Elder helping verify lineage records, approve join requests, and guide gatherings.",
      verifiedByElder: true,
    },
  });

  const sampleMember = await prisma.member.upsert({
    where: { id: "mbiine-family-member-01-2026" },
    update: {
      fullName: "Nuwabiine Mbiine Bonaventure",
      generation: 2,
      branchOrder: 1,
      verifiedByElder: true,
    },
    create: {
      id: "mbiine-family-member-01-2026",
      fullName: "Nuwabiine Mbiine Bonaventure",
      gender: "MALE",
      isLiving: true,
      isRootAncestor: false,
      generation: 2,
      branchOrder: 1,
      bio: "Approved family member.",
      verifiedByElder: true,
    },
  });

  // 3. Admin & Elder User Accounts
  const adminUser = await prisma.user.upsert({
    where: { id: "mbiine-admin-01-2026" },
    update: {
      email: "mnuwabiine@gmail.com",
      role: "ADMIN",
      status: "APPROVED",
      mustChangePassword: false,
      memberId: sampleMember.id,
    },
    create: {
      id: "mbiine-admin-01-2026",
      email: "mnuwabiine@gmail.com",
      phoneWhatsapp: "+256700000001",
      preferredChannel: "EMAIL",
      passwordHash: adminPasswordHash,
      mustChangePassword: false,
      role: "ADMIN",
      status: "APPROVED",
      approvedAt: new Date(),
      memberId: sampleMember.id,
    },
  });

  await prisma.user.upsert({
    where: { id: "mbiine-elder-01-2026" },
    update: {
      email: "nuwagabamcharles@yahoo.com",
      role: "ELDER",
      status: "APPROVED",
      approvedById: adminUser.id,
      memberId: elderOneMember.id,
    },
    create: {
      id: "mbiine-elder-01-2026",
      email: "nuwagabamcharles@gahoo.com",
      phoneWhatsapp: "+256777801430",
      preferredChannel: "WHATSAPP",
      passwordHash: elderPasswordHash,
      mustChangePassword: true,
      role: "ELDER",
      status: "APPROVED",
      approvedAt: new Date(),
      approvedById: adminUser.id,
      memberId: elderOneMember.id,
    },
  });

  await prisma.user.upsert({
    where: { id: "mbiine-family-member-01-2026" },
    update: {
      email: "mnuwabiine@gmail.com",
      role: "MEMBER",
      status: "APPROVED",
      approvedById: "mbiine-elder-01-2026",
      memberId: sampleMember.id,
    },
    create: {
      id: "mbiine-family-member-01-2026",
      email: "mnuwabiine@gmail.com",
      phoneWhatsapp: "+256760420592",
      preferredChannel: "WHATSAPP",
      passwordHash: memberPasswordHash,
      mustChangePassword: true,
      role: "MEMBER",
      status: "APPROVED",
      approvedAt: new Date(),
      approvedById: "mbiine-elder-01-2026",
      memberId: sampleMember.id,
    },
  });

  // 4. December 23 Get-Together Event (9 Poster Categories = 4,500,000 UGX)
  const gatheringEvent = await prisma.event.upsert({
    where: { id: "event-dec-23-gathering" },
    update: {
      title: "The Mbiine Family Get-Together",
      description:
        "Annual Mbiine family reunion, meal planning, RSVPs, and contribution tracking.",
      footerNote: "Comments, suggestions and contributions are highly encouraged.",
      eventDate: new Date("2026-12-23T10:00:00+03:00"),
      location: "Mbiine Family Home",
      currency: "UGX",
      targetBudget: BigInt(4_500_000),
      isFeatured: true,
    },
    create: {
      id: "event-dec-23-gathering",
      title: "The Mbiine Family Get-Together",
      description:
        "Annual Mbiine family reunion, meal planning, RSVPs, and contribution tracking.",
      footerNote: "Comments, suggestions and contributions are highly encouraged.",
      eventDate: new Date("2026-12-23T10:00:00+03:00"),
      location: "Mbiine Family Home",
      currency: "UGX",
      targetBudget: BigInt(4_500_000),
      isFeatured: true,
    },
  });

  const categories: SeedBudgetCategory[] = [
    {
      id: "cat-dec23-food",
      name: "Food (including Catering)",
      sortOrder: 1,
      allocatedAmount: 1_200_000,
      notes: "Includes itemized staples (UGX 780,000) plus catering service allocation.",
      items: [
        { id: "item-food-bananas", name: "Bananas", quantityNote: "10 bunches", estimatedAmount: 250_000 },
        { id: "item-food-rice", name: "Rice", quantityNote: "20 kg", estimatedAmount: 240_000 },
        { id: "item-food-potatoes", name: "Potatoes", quantityNote: "Sweet potatoes", estimatedAmount: 30_000 },
        { id: "item-food-irish", name: "Irish potatoes", quantityNote: "Portion", estimatedAmount: 60_000 },
        { id: "item-food-yams", name: "Yams", quantityNote: "Assorted", estimatedAmount: 10_000 },
        { id: "item-food-pumpkins", name: "Pumpkins", quantityNote: "Assorted", estimatedAmount: 20_000 },
        { id: "item-food-macrons", name: "Matooke (Macrons)", quantityNote: "Portion", estimatedAmount: 50_000 },
        { id: "item-food-gonja", name: "Gonja", quantityNote: "Bunch", estimatedAmount: 50_000 },
        { id: "item-food-karo", name: "Karo", quantityNote: "10 kg", estimatedAmount: 50_000 },
        { id: "item-food-chapati", name: "Chapati (Flour)", quantityNote: "2 pkts", estimatedAmount: 20_000 },
      ],
    },
    {
      id: "cat-dec23-sauce",
      name: "Sauce",
      sortOrder: 2,
      allocatedAmount: 1_580_000,
      items: [
        { id: "item-sauce-beef", name: "Beef", quantityNote: "30 kg", estimatedAmount: 540_000 },
        { id: "item-sauce-chicken", name: "Chicken", quantityNote: "15 birds", estimatedAmount: 525_000 },
        { id: "item-sauce-goat", name: "Goat", quantityNote: "2 goats", estimatedAmount: 400_000 },
        { id: "item-sauce-beans", name: "Beans (Fresh)", quantityNote: "Portion", estimatedAmount: 30_000 },
        { id: "item-sauce-peas", name: "Peas (Fresh)", quantityNote: "Portion", estimatedAmount: 50_000 },
        { id: "item-sauce-gnuts", name: "G-nuts", quantityNote: "Raw groundnuts", estimatedAmount: 30_000 },
      ],
    },
    {
      id: "cat-dec23-vegetables",
      name: "Vegetables",
      sortOrder: 3,
      allocatedAmount: 100_000,
      notes: "Grouped lump-sum allocation covering all 8 fresh vegetable items.",
      items: [
        { id: "item-veg-cabbage", name: "Cabbage", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-veg-beetroots", name: "Beetroots", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-veg-greens", name: "Dodo / Spinach / Ebugga", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-veg-entura", name: "Entura / Avocados", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-veg-french-beans", name: "French beans", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-veg-carrots", name: "Carrots", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-veg-onions", name: "Onions", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-veg-tomatoes", name: "Tomatoes", estimatedAmount: 0, isBundledInCategory: true },
      ],
    },
    {
      id: "cat-dec23-fruits",
      name: "Fruits",
      sortOrder: 4,
      allocatedAmount: 200_000,
      items: [
        { id: "item-fruits-melons", name: "Water melons", quantityNote: "4 melons", estimatedAmount: 40_000 },
        { id: "item-fruits-pineapples", name: "Pineapples", quantityNote: "10 pineapples", estimatedAmount: 30_000 },
        { id: "item-fruits-mangoes", name: "Mangoes", quantityNote: "Basket", estimatedAmount: 50_000 },
        { id: "item-fruits-oranges", name: "Oranges", quantityNote: "Portion", estimatedAmount: 20_000 },
        { id: "item-fruits-passions", name: "Passions", quantityNote: "Basket", estimatedAmount: 30_000 },
      ],
    },
    {
      id: "cat-dec23-ebirungo",
      name: "Ebirungo",
      sortOrder: 5,
      allocatedAmount: 220_000,
      items: [
        { id: "item-ebirungo-oil", name: "Cooking oil", quantityNote: "Jerrycan/portion", estimatedAmount: 60_000 },
        { id: "item-ebirungo-ghee", name: "Cow ghee (Eshabwe)", quantityNote: "4 kg", estimatedAmount: 100_000 },
        { id: "item-ebirungo-spices", name: "Spices", quantityNote: "Assorted", estimatedAmount: 50_000 },
      ],
    },
    {
      id: "cat-dec23-tea-items",
      name: "Tea Items",
      sortOrder: 6,
      allocatedAmount: 300_000,
      notes: "Includes morning tea accompaniments from draft sheet plus tea leaves, sugar, and milk.",
      items: [
        { id: "item-tea-bread", name: "Bread", quantityNote: "10 loaves", estimatedAmount: 50_000 },
        { id: "item-tea-eggs", name: "Eggs", quantityNote: "5 trays", estimatedAmount: 90_000 },
        { id: "item-tea-roasted-gnuts", name: "Roasted G-nuts", quantityNote: "Portion", estimatedAmount: 30_000 },
      ],
    },
    {
      id: "cat-dec23-disposables",
      name: "Disposables",
      sortOrder: 7,
      allocatedAmount: 100_000,
      notes: "Disposable plates, cups, serviettes, and serving ware.",
      items: [
        { id: "item-disp-plates-cups", name: "Plates, Cups & Serviettes", estimatedAmount: 0, isBundledInCategory: true },
      ],
    },
    {
      id: "cat-dec23-drinks",
      name: "Drinks",
      sortOrder: 8,
      allocatedAmount: 500_000,
      items: [
        { id: "item-drinks-water", name: "Water", quantityNote: "10 ctns", estimatedAmount: 100_000 },
        { id: "item-drinks-sodas", name: "Sodas", quantityNote: "10 ctns", estimatedAmount: 100_000 },
        { id: "item-drinks-beer", name: "Beer", quantityNote: "Covered under 500k Drinks allocation", estimatedAmount: 300_000 },
      ],
    },
    {
      id: "cat-dec23-tents-chairs",
      name: "Tents & Chairs",
      sortOrder: 9,
      allocatedAmount: 300_000,
      items: [
        { id: "item-tc-tents", name: "Tents", estimatedAmount: 0, isBundledInCategory: true },
        { id: "item-tc-chairs", name: "Chairs", estimatedAmount: 0, isBundledInCategory: true },
      ],
    },
  ];

  for (const cat of categories) {
    await prisma.budgetCategory.upsert({
      where: { id: cat.id },
      update: {
        name: cat.name,
        sortOrder: cat.sortOrder,
        allocatedAmount: BigInt(cat.allocatedAmount),
        notes: cat.notes ?? null,
        eventId: gatheringEvent.id,
      },
      create: {
        id: cat.id,
        name: cat.name,
        sortOrder: cat.sortOrder,
        allocatedAmount: BigInt(cat.allocatedAmount),
        notes: cat.notes ?? null,
        eventId: gatheringEvent.id,
      },
    });

    for (let idx = 0; idx < cat.items.length; idx += 1) {
      const item = cat.items[idx];
      await prisma.budgetItem.upsert({
        where: { id: item.id },
        update: {
          name: item.name,
          quantityNote: item.quantityNote ?? null,
          estimatedAmount: BigInt(item.estimatedAmount),
          isBundledInCategory: Boolean(item.isBundledInCategory),
          isPriceTbd: Boolean(item.isPriceTbd),
          sortOrder: idx + 1,
          categoryId: cat.id,
        },
        create: {
          id: item.id,
          name: item.name,
          quantityNote: item.quantityNote ?? null,
          estimatedAmount: BigInt(item.estimatedAmount),
          isBundledInCategory: Boolean(item.isBundledInCategory),
          isPriceTbd: Boolean(item.isPriceTbd),
          sortOrder: idx + 1,
          categoryId: cat.id,
        },
      });
    }
  }

  console.log("Seed completed: Admin, 1 Elder, sample Member, ThemeConfig, and 9 poster categories (4,500,000 UGX).");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });