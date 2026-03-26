export default {
  routes: [
    {
      method: 'GET',
      path: '/favorites/me',
      handler: 'favorite.me',
    },
    {
      method: 'POST',
      path: '/favorites',
      handler: 'favorite.createForMe',
    },
    {
      method: 'DELETE',
      path: '/favorites/talent/:talentId',
      handler: 'favorite.removeForMe',
    },
  ],
};
