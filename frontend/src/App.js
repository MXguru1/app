import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";

import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import CheckoutSuccess from "@/pages/CheckoutSuccess";
import DashboardLayout from "@/pages/dashboard/DashboardLayout";
import Overview from "@/pages/dashboard/Overview";
import LLMRouter from "@/pages/dashboard/LLMRouter";
import Spend from "@/pages/dashboard/Spend";
import AgentSwarm from "@/pages/dashboard/AgentSwarm";
import WarRoom from "@/pages/dashboard/WarRoom";
import Vault from "@/pages/dashboard/Vault";
import KnowledgeGraph from "@/pages/dashboard/KnowledgeGraph";
import Pentest from "@/pages/dashboard/Pentest";
import AuditLogs from "@/pages/dashboard/AuditLogs";
import Workspaces from "@/pages/dashboard/Workspaces";
import Plugins from "@/pages/dashboard/Plugins";
import Settings from "@/pages/dashboard/Settings";

function App() {
    return (
        <div className="App">
            <BrowserRouter>
                <AuthProvider>
                    <Routes>
                        <Route path="/" element={<Landing />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/reset-password" element={<ResetPassword />} />
                        <Route path="/checkout/success" element={<CheckoutSuccess />} />
                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute>
                                    <DashboardLayout />
                                </ProtectedRoute>
                            }
                        >
                            <Route index element={<Overview />} />
                            <Route path="llm-router" element={<LLMRouter />} />
                            <Route path="spend" element={<Spend />} />
                            <Route path="agents" element={<AgentSwarm />} />
                            <Route path="war-room" element={<WarRoom />} />
                            <Route path="vault" element={<Vault />} />
                            <Route path="knowledge" element={<KnowledgeGraph />} />
                            <Route path="pentest" element={<Pentest />} />
                            <Route path="audit" element={<AuditLogs />} />
                            <Route path="plugins" element={<Plugins />} />
                            <Route path="workspaces" element={<Workspaces />} />
                            <Route path="settings" element={<Settings />} />
                        </Route>
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </AuthProvider>
            </BrowserRouter>
        </div>
    );
}

export default App;
