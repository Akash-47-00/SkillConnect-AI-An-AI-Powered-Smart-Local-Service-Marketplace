import { apiRequest } from "./api.js";
import { categoryService } from "./categoryService.js";
import { providerService } from "./providerService.js";

const useMockMode = import.meta.env.VITE_AI_MODE !== "api";
const wait = (duration) => new Promise((resolve) => window.setTimeout(resolve, duration));

const CATEGORY_RULES = [
  { name: "Electrical", words: ["light", "fan", "wiring", "switch"] },
  { name: "Plumbing", words: ["leak", "tap", "pipe", "toilet"] },
  { name: "Cleaning", words: ["clean"] },
  { name: "Painting", words: ["paint"] },
  { name: "Appliance Repair", words: ["fridge", "ac", "washing machine"] },
  { name: "Tutoring", words: ["teach", "tutor", "exam"] },
  { name: "Car Mechanic", words: ["car", "bike", "engine"] },
];

function findCategoryName(text) {
  const normalized = String(text || "").toLowerCase();
  return CATEGORY_RULES.find((rule) => rule.words.some((word) => normalized.includes(word)))?.name ?? null;
}

function findCategory(categories, name) {
  const expected = name.toLowerCase();
  return categories.find((category) => String(category.category_name || "").trim().toLowerCase() === expected) ?? null;
}

async function mockChat(message) {
  await wait(800);
  const matchedName = findCategoryName(message);
  if (!matchedName) {
    return {
      reply: "I’m happy to help. Tell me a little more about the problem and what needs fixing.",
      suggested_category: null,
    };
  }

  const categoryResult = await categoryService.list();
  const category = findCategory(categoryResult?.categories || [], matchedName);
  if (!category) {
    return {
      reply: `That sounds like a ${matchedName} job. Tell me more about the work and I’ll help you find the right service.`,
      suggested_category: null,
    };
  }

  return {
    reply: `That sounds like a ${category.category_name} job. A local professional in this category may be able to help.`,
    suggested_category: {
      category_id: String(category.category_id),
      category_name: category.category_name,
    },
  };
}

export async function chat({ message, history = [] }) {
  if (useMockMode) return mockChat(message);
  return apiRequest("/ai/chat", { method: "POST", body: { message, history } });
}

async function mockRecommend({ category_id, location, max_budget }) {
  const filters = {
    category_id: category_id || undefined,
    location: location?.trim() || undefined,
    max_budget: max_budget === "" || max_budget === null || max_budget === undefined ? undefined : Number(max_budget),
    page: 1,
    limit: 50,
  };
  const providerResult = await providerService.list(filters);
  let categoryName = "local services";
  if (category_id) {
    try {
      const categoryResult = await categoryService.list();
      const category = (categoryResult?.categories || []).find((item) => String(item.category_id) === String(category_id));
      if (category?.category_name) categoryName = category.category_name;
    } catch {
      categoryName = "local services";
    }
  }
  const providers = Array.isArray(providerResult?.providers) ? providerResult.providers : [];
  const recommendations = providers
    .slice()
    .sort((left, right) => (Number(right.avg_rating) || 0) - (Number(left.avg_rating) || 0))
    .slice(0, 3)
    .map((provider) => ({
      reason: `Highly rated for ${categoryName}${location?.trim() ? ` in ${location.trim()}` : " near you"}.`,
      provider,
    }));

  return { recommendations };
}

export async function recommend({ description, category_id, location, max_budget }) {
  const fields = { description, category_id, location, max_budget };
  if (useMockMode) return mockRecommend(fields);
  return apiRequest("/ai/recommend", { method: "POST", body: fields });
}

export const aiService = { chat, recommend };
