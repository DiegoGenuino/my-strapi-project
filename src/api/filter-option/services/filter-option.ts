type RawRecord = {
  label?: string;
  slug?: string;
  order?: number;
  active?: boolean;
  available?: boolean;
};

type FilterOption = {
  label: string;
  value: string;
  order: number;
  active: boolean;
};

function mapOption(item: RawRecord): FilterOption | null {
  const label = String(item.label ?? '').trim();
  const value = String(item.slug ?? label).trim().toLowerCase();

  if (!label || !value) {
    return null;
  }

  return {
    label,
    value,
    order: Number.isFinite(Number(item.order)) ? Number(item.order) : 100,
    active: item.active !== false,
  };
}

export default ({ strapi }: { strapi: any }) => ({
  async getFilterOptions() {
    const [seniorities, softwares, talents] = await Promise.all([
      strapi.db.query('api::seniority.seniority').findMany({
        where: {
          active: true,
        },
        select: ['label', 'slug', 'order', 'active'],
        orderBy: [{ order: 'asc' }, { label: 'asc' }],
      }),
      strapi.db.query('api::software.software').findMany({
        where: {
          active: true,
        },
        select: ['label', 'slug', 'order', 'active'],
        orderBy: [{ order: 'asc' }, { label: 'asc' }],
      }),
      strapi.db.query('api::talent.talent').findMany({
        select: ['available'],
      }),
    ]);

    const availabilityCount = talents.reduce(
      (acc, talent) => {
        if ((talent as RawRecord).available) {
          acc.available += 1;
        } else {
          acc.busy += 1;
        }

        return acc;
      },
      { available: 0, busy: 0 },
    );

    const seniorityItems = (seniorities as RawRecord[])
      .map(mapOption)
      .filter((item): item is FilterOption => Boolean(item));

    const softwareItems = (softwares as RawRecord[])
      .map(mapOption)
      .filter((item): item is FilterOption => Boolean(item));

    return {
      seniorities: seniorityItems,
      softwares: softwareItems,
      availability: [
        {
          label: `Todos (${talents.length})`,
          value: 'all',
          order: 0,
          active: true,
        },
        {
          label: `Disponivel (${availabilityCount.available})`,
          value: 'available',
          order: 1,
          active: true,
        },
        {
          label: `Em projeto (${availabilityCount.busy})`,
          value: 'busy',
          order: 2,
          active: true,
        },
      ],
    };
  },
});
