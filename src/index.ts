import type { Core } from '@strapi/strapi';

type RawRecord = Record<string, unknown>;

type TaxonomyEntry = {
  id: number;
  label: string;
  slug?: string;
  order?: number;
  active?: boolean;
};

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function asRecord(value: unknown): RawRecord {
  return value && typeof value === 'object' ? (value as RawRecord) : {};
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeSeniority(value: unknown): string | null {
  const normalized = String(value ?? '').trim().toUpperCase();

  if (!normalized) {
    return null;
  }

  const map: Record<string, string> = {
    JUNIOR: 'JÚNIOR',
    JÚNIOR: 'JÚNIOR',
    PLENO: 'PLENO',
    SENIOR: 'SÊNIOR',
    SÊNIOR: 'SÊNIOR',
    LEAD: 'LEAD',
    DIRETOR: 'DIRETOR',
    ESTAGIARIO: 'ESTAGIÁRIO',
    ESTAGIÁRIO: 'ESTAGIÁRIO',
  };

  return map[normalized] ?? null;
}

function normalizeSoftwareLabel(value: unknown): string | null {
  const label = String(value ?? '').trim().toUpperCase();
  return label || null;
}

function extractSoftwareLabels(value: unknown): string[] {
  const items = asArray<unknown>(value);

  return items
    .map((item) => {
      if (typeof item === 'string') {
        return normalizeSoftwareLabel(item);
      }

      const obj = asRecord(item);
      return normalizeSoftwareLabel(obj.label ?? obj.name ?? obj.slug ?? '');
    })
    .filter((item): item is string => Boolean(item));
}

function uniqueSorted(values: string[]) {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

async function ensurePermission(
  strapi: Core.Strapi,
  roleId: number,
  action: string,
) {
  const existingPermission = await strapi.db
    .query('plugin::users-permissions.permission')
    .findOne({
      where: {
        role: roleId,
        action,
      },
    });

  if (existingPermission?.id) {
    if (!existingPermission.enabled) {
      await strapi.db
        .query('plugin::users-permissions.permission')
        .update({
          where: {
            id: existingPermission.id,
          },
          data: {
            enabled: true,
          },
        });
    }
    return;
  }

  await strapi.db.query('plugin::users-permissions.permission').create({
    data: {
      role: roleId,
      action,
      enabled: true,
    },
  });
}

async function ensureTaxonomyEntries(
  strapi: Core.Strapi,
  uid: 'api::seniority.seniority' | 'api::software.software',
  labels: string[],
) {
  const existing = (await strapi.db.query(uid).findMany({
    select: ['id', 'label', 'slug', 'order', 'active'],
  })) as TaxonomyEntry[];

  const bySlug = new Map(existing.map((item) => [slugify(item.label), item]));
  const idByLabel = new Map<string, number>();

  for (const label of labels) {
    const key = slugify(label);
    const current = bySlug.get(key);

    if (current?.id) {
      idByLabel.set(label, Number(current.id));

      if (current.active === false) {
        await strapi.db.query(uid as any).update({
          where: {
            id: Number(current.id),
          },
          data: {
            active: true,
          },
        });
      }

      continue;
    }

    const created = await strapi.db.query(uid as any).create({
      data: {
        label,
        active: true,
      },
    });

    idByLabel.set(label, Number((created as RawRecord).id));
  }

  return idByLabel;
}

async function syncTalentRelations(strapi: Core.Strapi) {
  const talents = asArray<RawRecord>(
    await strapi.db.query('api::talent.talent').findMany({
      select: ['id', 'seniority'],
      populate: {
        softwares: true,
        seniorityRef: {
          select: ['id'],
        },
        softwareRefs: {
          select: ['id'],
        },
      },
    }),
  );

  const seniorityLabels = uniqueSorted(
    talents
      .map((talent) => normalizeSeniority(talent.seniority))
      .filter((item): item is string => Boolean(item)),
  );

  const softwareLabels = uniqueSorted(
    talents.flatMap((talent) => extractSoftwareLabels(talent.softwares)),
  );

  const seniorityIdByLabel = await ensureTaxonomyEntries(
    strapi,
    'api::seniority.seniority',
    seniorityLabels,
  );

  const softwareIdByLabel = await ensureTaxonomyEntries(
    strapi,
    'api::software.software',
    softwareLabels,
  );

  for (const talent of talents) {
    const talentId = Number(talent.id);
    if (!Number.isFinite(talentId)) {
      continue;
    }

    const existingSeniorityId = Number(asRecord(talent.seniorityRef).id || 0) || null;
    const existingSoftwareIds = uniqueSorted(
      asArray<RawRecord>(talent.softwareRefs)
        .map((entry) => Number(entry.id))
        .filter((id) => Number.isFinite(id) && id > 0)
        .map(String),
    ).map(Number);

    const nextSeniorityLabel = normalizeSeniority(talent.seniority);
    const nextSeniorityId = nextSeniorityLabel
      ? seniorityIdByLabel.get(nextSeniorityLabel) ?? null
      : null;

    const nextSoftwareIds = uniqueSorted(
      extractSoftwareLabels(talent.softwares)
        .map((label) => softwareIdByLabel.get(label))
        .filter((id): id is number => Number.isFinite(id) && Number(id) > 0)
        .map(String),
    ).map(Number);

    const sameSeniority = existingSeniorityId === nextSeniorityId;
    const sameSoftware = existingSoftwareIds.join('|') === nextSoftwareIds.join('|');

    if (sameSeniority && sameSoftware) {
      continue;
    }

    await strapi.entityService.update('api::talent.talent' as any, talentId, {
      data: {
        seniorityRef: nextSeniorityId,
        softwareRefs: {
          set: nextSoftwareIds,
        },
      } as any,
    });
  }
}

async function backfillFeaturedProjectContent(strapi: Core.Strapi) {
  const talents = asArray<RawRecord>(
    await strapi.db.query('api::talent.talent').findMany({
      select: ['id', 'Name', 'role'],
      populate: {
        featuredProject: {
          populate: {
            links: true,
            credits: true,
          },
        },
      },
    }),
  );

  for (const talent of talents) {
    const talentId = Number(talent.id);
    if (!Number.isFinite(talentId)) {
      continue;
    }

    const featuredProject = asRecord(talent.featuredProject);
    const title = String(featuredProject.title ?? '').trim();

    if (!title) {
      continue;
    }

    const hasShortDescription = String(featuredProject.shortDescription ?? '').trim().length > 0;
    const hasDescription = String(featuredProject.description ?? '').trim().length > 0;
    const hasChallenge = String(featuredProject.challenge ?? '').trim().length > 0;
    const hasSolution = String(featuredProject.solution ?? '').trim().length > 0;
    const hasResults = String(featuredProject.results ?? '').trim().length > 0;

    if (hasShortDescription && hasDescription && hasChallenge && hasSolution && hasResults) {
      continue;
    }

    const talentName = String(talent.Name ?? '').trim() || 'Talento';
    const role = String(talent.role ?? '').trim() || 'Artista';

    await strapi.entityService.update('api::talent.talent' as any, talentId, {
      data: {
        featuredProject: {
          ...featuredProject,
          shortDescription: hasShortDescription
            ? featuredProject.shortDescription
            : `Projeto ${title} desenvolvido por ${talentName}.`,
          description: hasDescription
            ? featuredProject.description
            : `${title} e um case conduzido por ${talentName} (${role}), com foco em entrega visual de alto impacto.`,
          challenge: hasChallenge
            ? featuredProject.challenge
            : 'Desafio ainda nao descrito no painel. Defina contexto, restricoes e objetivo de negocio.',
          solution: hasSolution
            ? featuredProject.solution
            : 'Solucao ainda nao descrita no painel. Detalhe estrategia criativa e pipeline tecnico aplicado.',
          results: hasResults
            ? featuredProject.results
            : 'Resultados ainda nao descritos no painel. Adicione impactos, aprendizados e indicadores relevantes.',
        },
      } as any,
    });
  }
}

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    const authenticatedRole = await strapi.db
      .query('plugin::users-permissions.role')
      .findOne({
        where: {
          type: 'authenticated',
        },
      });

    if (!authenticatedRole?.id) {
      return;
    }

    const requiredActions = [
      'api::favorite.favorite.me',
      'api::favorite.favorite.createForMe',
      'api::favorite.favorite.removeForMe',
    ];

    for (const action of requiredActions) {
      await ensurePermission(strapi, Number(authenticatedRole.id), action);
    }

    await syncTalentRelations(strapi);
  },
};
