import React from "react";
import UserTable from "./userTable";
import axios from "axios";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { users_endpoint } from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { redirect } from "next/navigation";

export default async function Sharelist() {
  const headers = await authHeaders();

  const usersPromise = headers.Authorization
    ? axios
        .get(`${SERVER_BASE_URL}${users_endpoint}`, { headers, timeout: 8000 })
        .then((response) => response.data)
        .catch((err) => {
          if (err.response?.status === 403 || err.response?.status === 401) {
            redirect("/");
          }
          return [];
        })
    : Promise.resolve([]);

  const [me, data] = await Promise.all([
    requireFeature("users"),
    usersPromise,
  ]);

  return <UserTable datas={data} username={me?.username} />;
}
