import { factories } from '@strapi/strapi';

function ensureAuthUser(ctx: any) {
  const user = ctx.state?.user;

  if (!user?.id) {
    return null;
  }

  return user;
}

export default factories.createCoreController('api::favorite.favorite', ({ strapi }) => ({
  async me(ctx) {
    const user = ensureAuthUser(ctx);

    if (!user) {
      return ctx.unauthorized('Authentication required.');
    }

    const rows = await strapi.db.query('api::favorite.favorite').findMany({
      where: {
        user: user.id,
      },
      populate: {
        talent: {
          select: ['id'],
        },
      },
      orderBy: {
        id: 'desc',
      },
    });

    const talentIds = rows
      .map((row: any) => String(row?.talent?.id ?? '').trim())
      .filter(Boolean);

    ctx.body = {
      data: talentIds,
    };
  },

  async createForMe(ctx) {
    const user = ensureAuthUser(ctx);

    if (!user) {
      return ctx.unauthorized('Authentication required.');
    }

    const talentIdRaw = ctx.request.body?.talentId;
    const talentId = Number(talentIdRaw);

    if (!Number.isFinite(talentId) || talentId <= 0) {
      return ctx.badRequest('Invalid talentId.');
    }

    const talent = await strapi.db.query('api::talent.talent').findOne({
      where: { id: talentId },
      select: ['id'],
    });

    if (!talent) {
      return ctx.notFound('Talent not found.');
    }

    const existing = await strapi.db.query('api::favorite.favorite').findOne({
      where: {
        user: user.id,
        talent: talentId,
      },
      select: ['id'],
    });

    if (existing) {
      ctx.body = {
        data: {
          favoriteId: String(existing.id),
          talentId: String(talentId),
          favorited: true,
        },
      };
      return;
    }

    const created = await strapi.entityService.create('api::favorite.favorite', {
      data: {
        user: user.id,
        talent: talentId,
      },
    });

    ctx.body = {
      data: {
        favoriteId: String(created.id),
        talentId: String(talentId),
        favorited: true,
      },
    };
  },

  async removeForMe(ctx) {
    const user = ensureAuthUser(ctx);

    if (!user) {
      return ctx.unauthorized('Authentication required.');
    }

    const talentIdRaw = ctx.params?.talentId;
    const talentId = Number(talentIdRaw);

    if (!Number.isFinite(talentId) || talentId <= 0) {
      return ctx.badRequest('Invalid talentId.');
    }

    const existing = await strapi.db.query('api::favorite.favorite').findOne({
      where: {
        user: user.id,
        talent: talentId,
      },
      select: ['id'],
    });

    if (!existing) {
      ctx.body = {
        data: {
          talentId: String(talentId),
          favorited: false,
        },
      };
      return;
    }

    await strapi.entityService.delete('api::favorite.favorite', existing.id);

    ctx.body = {
      data: {
        talentId: String(talentId),
        favorited: false,
      },
    };
  },
}));
