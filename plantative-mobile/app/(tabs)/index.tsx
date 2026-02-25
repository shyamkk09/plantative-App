import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function Dashboard() {
    const [role, setRole] = useState("farmer");
    const router = useRouter();

    useEffect(() => {
        AsyncStorage.getItem("role").then((r) => setRole(r || "farmer"));
    }, []);

    const handleLogout = async () => {
        await AsyncStorage.removeItem("token");
        await AsyncStorage.removeItem("role");
        router.replace("/login");
    };

    const isOfficer = role === "admin" || role === "verifier" || role === "officer";

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.welcomeText}>
                    Welcome back, {isOfficer ? "Officer" : "Farmer"}!
                </Text>
                <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
                    <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
            </View>

            {!isOfficer ? (
                <View style={styles.statsContainer}>
                    <View style={styles.statCard}>
                        <Ionicons name="leaf" size={32} color="#2e7d32" />
                        <Text style={styles.statValue}>12</Text>
                        <Text style={styles.statLabel}>Total Scans</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Ionicons name="warning" size={32} color="#fb8c00" />
                        <Text style={styles.statValue}>2</Text>
                        <Text style={styles.statLabel}>Alerts</Text>
                    </View>
                </View>
            ) : (
                <View style={styles.statsContainer}>
                    <View style={styles.statCard}>
                        <Ionicons name="document-text" size={32} color="#2e7d32" />
                        <Text style={styles.statValue}>145</Text>
                        <Text style={styles.statLabel}>Total Reports</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Ionicons name="checkmark-circle" size={32} color="#1565c0" />
                        <Text style={styles.statValue}>89</Text>
                        <Text style={styles.statLabel}>Verified</Text>
                    </View>
                </View>
            )}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Quick Actions</Text>
                {!isOfficer ? (
                    <>
                        <TouchableOpacity style={styles.actionButton} onPress={() => router.push("/scan")}>
                            <Ionicons name="camera" size={24} color="#fff" />
                            <Text style={styles.actionText}>Scan New Crop</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionButtonSecondary} onPress={() => router.push("/history")}>
                            <Ionicons name="time" size={24} color="#2e7d32" />
                            <Text style={styles.actionTextSecondary}>View Past Scans</Text>
                        </TouchableOpacity>
                    </>
                ) : (
                    <TouchableOpacity style={styles.actionButton} onPress={() => router.push("/officer-reports")}>
                        <Ionicons name="folder-open" size={24} color="#fff" />
                        <Text style={styles.actionText}>Review Pending Reports</Text>
                    </TouchableOpacity>
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f4fcf4",
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        padding: 20,
        backgroundColor: "#fff",
        borderBottomWidth: 1,
        borderBottomColor: "#e0e0e0",
    },
    welcomeText: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#333",
    },
    logoutButton: {
        padding: 8,
        backgroundColor: "#ffebee",
        borderRadius: 8,
    },
    logoutText: {
        color: "#c62828",
        fontWeight: "600",
    },
    statsContainer: {
        flexDirection: "row",
        padding: 20,
        justifyContent: "space-between",
    },
    statCard: {
        flex: 1,
        backgroundColor: "#fff",
        padding: 20,
        borderRadius: 16,
        alignItems: "center",
        marginHorizontal: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    statValue: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#333",
        marginTop: 10,
    },
    statLabel: {
        fontSize: 14,
        color: "#666",
        marginTop: 4,
    },
    section: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 15,
    },
    actionButton: {
        backgroundColor: "#2e7d32",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
    },
    actionText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "bold",
        marginLeft: 10,
    },
    actionButtonSecondary: {
        backgroundColor: "#e8f5e9",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        borderRadius: 12,
    },
    actionTextSecondary: {
        color: "#2e7d32",
        fontSize: 16,
        fontWeight: "bold",
        marginLeft: 10,
    },
});
