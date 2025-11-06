"use client";
import { useState } from "react";
import { loginUser } from "../../utils/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const router=useRouter()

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
    alert(" " + res.message);
  }
};


  return (
    <Card>

       <div className="flex flex-col items-center">
      <CardHeader className="text-xl font-bold mb-4">Login</CardHeader>
      <CardContent>
         <form onSubmit={handleSubmit} className="flex flex-col gap-3">

        <input
          type="email"
          name="email"
          placeholder="Email"
          onChange={handleChange}
          className="border p-2"
        />
        <input
          type="password"
          name="password"
          placeholder="Password"
          onChange={handleChange}
          className="border p-2"
        />
        <button className="bg-blue-600 text-white px-4 py-2 rounded">
          Login
        </button>
        <p>
          Don’t have an account? <Link href="/register">Register</Link>
        </p>




        
      </form>
      </CardContent>
     
    </div>
    </Card>
   
  );
}
