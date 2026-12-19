exports.register = async (agent, overrides = {}) => {
  const response = await agent.post('/api/auth/register').send({
    name: 'Test User',
    email: 'test@example.com',
    password: 'Str0ng-test-password!',
    ...overrides,
  });
  if (response.status !== 201) throw new Error(`Could not create test user: ${response.body.message}`);
  return response.body.data;
};
