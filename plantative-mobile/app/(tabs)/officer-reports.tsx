import { View, Text, StyleSheet, FlatList, ActivityIndicator, Image } from "react-native";
import { useEffect, useState } from "react";
import { cropService } from "../../services/crop.service";
import { Ionicons } from "@expo/vector-icons";

export default function OfficerReportsScreen() {
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            setLoading(true);
            const res = await cropService.getOfficerReports();
            setReports(res?.data || []);
        } catch (error) {
            alert("Failed to fetch reports");
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} />
            <View style={styles.cardInfo}>
                <Text style={styles.farmerName}>{item.farmer?.firstName} {item.farmer?.lastName}</Text>
                <Text style={styles.cropType}>{item.mlResults?.cropType?.toUpperCase()} - <Text style={[styles.healthStatus, { color: item.mlResults?.healthStatus === 'healthy' ? '#2e7d32' : '#c62828' }]}>{item.mlResults?.healthStatus?.toUpperCase()}</Text></Text>
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
            </View>
            <View style={styles.actionIcon}>
                <Ionicons name="shield-checkmark" size={24} color="#1565c0" />
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>All Farmer Reports</Text>
            {loading ? (
                <ActivityIndicator size="large" color="#2e7d32" style={styles.loader} />
            ) : reports.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="folder-open-outline" size={48} color="#ccc" />
                    <Text style={styles.emptyText}>No reports to review.</Text>
                </View>
            ) : (
                <FlatList
                    data={reports}
                    keyExtractor={(item) => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#e8f5e9" }, // Slightly different background to distinguish Officer view
    title: { fontSize: 24, fontWeight: "bold", padding: 20, color: "#1565c0" },
    loader: { marginTop: 50 },
    list: { paddingHorizontal: 20, paddingBottom: 20 },
    card: {
        flexDirection: "row",
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 12,
        marginBottom: 15,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderLeftWidth: 4,
        borderLeftColor: "#1565c0",
    },
    thumbnail: {
        width: 50,
        height: 50,
        borderRadius: 8,
        backgroundColor: "#e0e0e0",
    },
    cardInfo: { flex: 1, marginLeft: 15 },
    farmerName: { fontSize: 16, fontWeight: "bold", color: "#333", marginBottom: 2 },
    cropType: { fontSize: 14, color: "#555" },
    healthStatus: { fontWeight: "600" },
    date: { fontSize: 12, color: "#888", marginTop: 4 },
    actionIcon: { padding: 8, backgroundColor: "#e3f2fd", borderRadius: 8 },
    emptyState: { alignItems: "center", justifyContent: "center", flex: 1 },
    emptyText: { fontSize: 16, color: "#888", marginTop: 10 },
});
