function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type FeaturedProjectInput = {
  title?: unknown;
  slug?: unknown;
};

function ensureFeaturedProjectSlug(data: Record<string, unknown>) {
  const featuredProject = data.featuredProject as FeaturedProjectInput | undefined;

  if (!featuredProject || typeof featuredProject !== 'object') {
    return;
  }

  const title = String(featuredProject.title ?? '').trim();

  if (!title) {
    return;
  }

  const slug = slugify(title);

  if (!slug) {
    return;
  }

  featuredProject.slug = slug;
}

export default {
  beforeCreate(event: { params: { data?: Record<string, unknown> } }) {
    if (!event.params.data) {
      return;
    }

    ensureFeaturedProjectSlug(event.params.data);
  },

  beforeUpdate(event: { params: { data?: Record<string, unknown> } }) {
    if (!event.params.data) {
      return;
    }

    ensureFeaturedProjectSlug(event.params.data);
  },
};
