import { DataSource, DataSourceOptions } from "typeorm";
import { Profile } from "../entities/Profile.js";
import { Organization } from "../entities/Organization.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { UserRole } from "../entities/UserRole.js";

export const testDataSourceOptions: DataSourceOptions = {
  type: "sqlite",
  database: ":memory:",
  entities: [Profile, Organization, OrganizationMember, UserRole],
  synchronize: true,
  logging: false,
};

export const testDataSource = new DataSource(testDataSourceOptions);
