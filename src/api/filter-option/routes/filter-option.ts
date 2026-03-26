export default {
  routes: [
    {
      method: 'GET',
      path: '/filter-options',
      handler: 'filter-option.find',
      config: {
        auth: false,
      },
    },
  ],
};
