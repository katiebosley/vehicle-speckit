import db from "../models/index.js";
import { ROLES } from "../models/user.model.js";
import logger from "../config/logger.js";

const User = db.user;
const AreaAdmin = db.areaAdmin;

const exports = {};

const validateName = (value, label) => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) {
    return { error: `${label} is required.` };
  }
  if (trimmed.length > 100) {
    return { error: `${label} must be 100 characters or fewer.` };
  }
  return { value: trimmed };
};

exports.findMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    return res.send(user);
  } catch (err) {
    logger.error(`profile.findMe failed: ${err.message}`);
    return res.status(500).send({ message: "Could not load profile." });
  }
};

exports.updateMe = async (req, res) => {
  const { firstName, lastName, phone } = req.body ?? {};

  const first = validateName(firstName, "First name");
  if (first.error) {
    return res.status(400).send({ message: first.error });
  }

  const last = validateName(lastName, "Last name");
  if (last.error) {
    return res.status(400).send({ message: last.error });
  }

  const trimmedPhone = typeof phone === "string" ? phone.trim() : "";
  if (trimmedPhone.length > 20) {
    return res.status(400).send({ message: "Phone must be 20 characters or fewer." });
  }

  try {
    const user = await User.findByPk(req.user.id);
    await user.update({
      firstName: first.value,
      lastName: last.value,
      phone: trimmedPhone || null,
    });
    return res.send(user);
  } catch (err) {
    logger.error(`profile.updateMe failed: ${err.message}`);
    return res.status(500).send({ message: "Could not update profile." });
  }
};

/** Dev/test only: switch the signed-in user's role without going through Users admin. */
exports.updateTestingRole = async (req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(404).send({ message: "Not found." });
  }

  const { role } = req.body ?? {};
  if (role !== "admin" && role !== "requestor") {
    return res.status(400).send({ message: "Role must be admin or requestor." });
  }

  try {
    const user = await User.findByPk(req.user.id);
    await db.sequelize.transaction(async (transaction) => {
      if (user.role === "area_admin" && role !== "area_admin") {
        await db.areaAdmin.destroy({ where: { userId: user.id }, transaction });
      }
      await user.update({ role }, { transaction });
    });
    return res.send(user);
  } catch (err) {
    logger.error(`profile.updateTestRole failed: ${err.message}`);
    return res.status(500).send({ message: "Could not update role." });
  }
};

export default exports;
