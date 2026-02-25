import { View, Text, StyleSheet, FlatList, ActivityIndicator, Image } from "react-native";
import { useEffect, useState } from "react";
import { cropService } from "../../services/crop.service";
import { Ionicons } from "@expo/vector-icons";

export default function HistoryScreen() {
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const res = await cropService.getHistory();
            setHistory(res?.data || []);
        } catch (error) {
            alert("Failed to fetch history");
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} />
            <View style={styles.cardInfo}>
                <Text style={styles.cropType}>{item.mlResults?.cropType?.toUpperCase()}</Text>
                <Text style={[styles.healthStatus, { color: item.mlResults?.healthStatus === 'healthy' ? '#2e7d32' : '#c62828' }]}>
                    {item.mlResults?.healthStatus?.toUpperCase()}
                </Text>
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#ccc" style={styles.chevron} />
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Scan History</Text>
            {loading ? (
                <ActivityIndicator size="large" color="#2e7d32" style={styles.loader} />
            ) : history.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="leaf-outline" size={48} color="#ccc" />
                    <Text style={styles.emptyText}>No scans yet.</Text>
                </View>
            ) : (
                <FlatList
                    data={history}
                    keyExtractor={(item) => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#f4fcf4" },
    title: { fontSize: 24, fontWeight: "bold", padding: 20, color: "#2e7d32" },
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
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    thumbnail: {
        width: 60,
        height: 60,
        borderRadius: 8,
        backgroundColor: "#e0e0e0",
    },
    cardInfo: { flex: 1, marginLeft: 15 },
    cropType: { fontSize: 16, fontWeight: "bold", color: "#333" },
    healthStatus: { fontSize: 14, fontWeight: "600", marginTop: 4 },
    date: { fontSize: 12, color: "#888", marginTop: 4 },
    chevron: { marginLeft: 10 },
    emptyState: { alignItems: "center", justifyContent: "center", flex: 1 },
    emptyText: { fontSize: 16, color: "#888", marginTop: 10 },
});
