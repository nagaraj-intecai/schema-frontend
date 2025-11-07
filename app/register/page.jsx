"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerUser } from "@/utils/api";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const router = useRouter();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await registerUser(form);
    alert(res.message);

    if (res.success) {
      router.push("/login");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100 px-4">
      <Card className="w-full max-w-md shadow-lg border border-gray-200 rounded-2xl bg-white/90 backdrop-blur-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-green-700">
            Create Account 🌱
          </CardTitle>
          <CardDescription className="text-gray-500">
            Join us and start building your schemas today
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
            <div>
              <label className="text-sm font-medium text-gray-600">Name</label>
              <Input
                type="text"
                name="name"
                placeholder="Your name"
                onChange={handleChange}
                required
                className="mt-1"
              />
            </div>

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
              className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg transition"
            >
              Register
            </Button>

            <p className="text-center text-sm text-gray-500 mt-2">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-green-600 hover:underline font-medium"
              >
                Login
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
