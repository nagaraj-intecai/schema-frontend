"use client";

import { useState } from "react";
import { loginUser } from "../../utils/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
}from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const router = useRouter();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await loginUser(form);

    if (res.success) {
      alert("Login successful!");
      localStorage.setItem("token", res.token);

      const pending = localStorage.getItem("pendingSchema");
      if (pending) {
        const { tableName, code } = JSON.parse(pending);

        try {
          const saveRes = await fetch("http://localhost:5000/api/schema/save", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${res.token}`,
            },
            body: JSON.stringify({ tableName, code, fields: [] }),
          });

          const saveData = await saveRes.json();
          if (saveData.success) {
            alert(`Schema "${saveData.schema.tableName}" saved successfully after login!`);
          } else {
            alert(saveData.message);
          }
        } catch (error) {
          alert("Error saving schema after login.");
        }

        localStorage.removeItem("pendingSchema");
      }

      router.push("/Home");
    } else {
      alert(res.message || "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <Card className="w-full max-w-md shadow-lg border border-gray-200 rounded-2xl bg-white/90 backdrop-blur-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-blue-700">Welcome Back </CardTitle>
          <CardDescription className="text-gray-500">
            Please log in to your account
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
            <div>
              <label className="text-sm font-medium text-gray-600">Email</label>
              <Input
                type="email"
                name="email"
                placeholder="you@example.com"
                onChange={handleChange}
                required
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600">Password</label>
              <Input
                type="password"
                name="password"
                placeholder="••••••••"
                onChange={handleChange}
                required
                className="mt-1"
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition"
            >
              Login
            </Button>

            <p className="text-center text-sm text-gray-500 mt-2">
              Don’t have an account?{" "}
              <Link
                href="/register"
                className="text-blue-600 hover:underline font-medium"
              >
                Register
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
