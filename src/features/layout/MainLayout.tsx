import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "./layout.css";

const MainLayout: React.FC = () => {
  return (
    <div className="layout">
      <Sidebar />

      <div className="main-column">
        <Header />

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
