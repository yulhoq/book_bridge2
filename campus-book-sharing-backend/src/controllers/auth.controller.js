const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  return new ApiResponse(201, 'Registration successful', { user, token }).send(res);
});

const login = asyncHandler(async (req, res) => {
  const { universityEmail, password } = req.body;
  const { user, token } = await authService.login(universityEmail, password);
  return new ApiResponse(200, 'Login successful', { user, token }).send(res);
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user.id, currentPassword, newPassword);
  return new ApiResponse(200, 'Password changed successfully').send(res);
});

const me = asyncHandler(async (req, res) => {
  return new ApiResponse(200, 'Current user', req.user).send(res);
});

module.exports = { register, login, changePassword, me };
