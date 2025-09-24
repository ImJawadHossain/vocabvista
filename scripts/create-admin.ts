import { storage } from "../server/storage";
import { hashPassword } from "../server/auth";

async function createAdminUser() {
  try {
    // Check if admin user already exists
    const existingAdmin = await storage.getUserByUsername("Admin");
    if (existingAdmin) {
      console.log("Admin user already exists");
      return;
    }

    // Hash the password
    const hashedPassword = await hashPassword("admin");

    // Create admin user
    const adminUser = await storage.createUser({
      username: "Admin",
      password: hashedPassword,
      email: "admin@vocabbuilder.com",
      firstName: "Admin",
      lastName: "User",
      isAdmin: true,
    });

    console.log("Admin user created successfully:", {
      id: adminUser.id,
      username: adminUser.username,
      email: adminUser.email,
      isAdmin: adminUser.isAdmin,
    });
  } catch (error) {
    console.error("Error creating admin user:", error);
  }
}

createAdminUser();