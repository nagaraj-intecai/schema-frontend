"use client";
import { useEffect } from "react";
import socket from "@/utils/socket";

export default function SocketTest() {
  useEffect(() => {
    socket.on("connect", () => {
      console.log("✅ Connected to Socket:", socket.id);
      socket.emit("message", "Hello from frontend!");
    });

    socket.on("message", (data) => console.log("📨 Message:", data));

    return () => {
      socket.off("connect");
      socket.off("message");
    };
  }, []);

  return <h1>Socket Connected ✅</h1>;
}
