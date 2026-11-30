
import mongoose from "mongoose";

const connectDatabase = async (): Promise<void> => {
  try {
    console.log("Attempting MongoDB connection...");

    const connection = await mongoose.connect(process.env.MONGODB_URI as string);

    console.log(
      `MongoDB connected: ${connection.connection.host}`
    );

  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
};

export default connectDatabase;
