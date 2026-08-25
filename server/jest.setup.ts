import dotenv from "dotenv";

dotenv.config({ path: ".env.test" });

declare const jest: any;
declare const beforeAll: any;
declare const afterAll: any;
declare const global: any;

jest.setTimeout(10000);

beforeAll(async () => {
});

afterAll(async () => {
});

global.testUser = {
  email: "test@example.com",
  password: "testpassword123",
  fullName: "Test User",
};