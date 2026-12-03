export const MAINTENANCE_REQUEST_STATUSES = ["open", "in_progress", "resolved"];
export const MAINTENANCE_URGENCIES = ["low", "medium", "high"];

export default (sequelize, Sequelize) => {
  const MaintenanceRequest = sequelize.define(
    "maintenanceRequest",
    {
      reporterId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      vehicleId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      urgency: {
        type: Sequelize.ENUM(...MAINTENANCE_URGENCIES),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM(...MAINTENANCE_REQUEST_STATUSES),
        allowNull: false,
        defaultValue: "open",
      },
      mileageAtReport: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      requestId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      resolutionNotes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      startedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      resolvedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      resolvedBy: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "maintenance_requests",
      underscored: true,
    }
  );

  return MaintenanceRequest;
};
