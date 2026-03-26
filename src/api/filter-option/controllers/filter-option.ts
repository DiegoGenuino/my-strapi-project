export default ({ strapi }: { strapi: any }) => ({
  async find(ctx) {
    const data = await strapi
      .service('api::filter-option.filter-option')
      .getFilterOptions();

    ctx.body = {
      data,
    };
  },
});
