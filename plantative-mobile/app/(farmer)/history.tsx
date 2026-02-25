import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { Card } from "../../src/components/Card";
import { COLORS, SPACING, RADIUS } from "../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/services/api";

export default function HistoryScreen() {
    const router = useRouter();
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchHistory = async () => {
        try {
            const response = await api.get("/crops/history");
            setHistory(response.data.data);
        } catch (error) {
            console.error("Fetch history error:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchHistory();
    };

    const getStatusStyle = (status: string) => {
        switch (status.toLowerCase()) {
            case 'healthy':
                return { color: COLORS.success, bg: '#E8F5E9' };
            case 'action required':
            case 'diseased':
                return { color: COLORS.error, bg: '#FEEBEE' };
            default:
                return { color: COLORS.primary, bg: '#E8F5E9' };
        }
    };

    const renderItem = ({ item }: { item: any }) => {
        const statusStyle = getStatusStyle(item.mlResults?.healthStatus || 'Healthy');

        return (
            <TouchableOpacity
                onPress={() => router.push({
                    pathname: "/(farmer)/report/[id]",
                    params: { id: item._id }
                })}
            >
                <Card variant="elevated" style={styles.historyCard}>
                    <View style={styles.cardContent}>
                        <View style={styles.infoSection}>
                            <Text style={styles.cropTitle}>{item.mlResults?.cropType || "Unknown Animal"}</Text>
                            <Text style={styles.dateText}>
                                {new Date(item.createdAt).toLocaleDateString(undefined, {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric'
                                })}
                            </Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                            <Text style={[styles.statusText, { color: statusStyle.color }]}>
                                {item.mlResults?.healthStatus || "Healthy"}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.border} />
                    </View>
                </Card>
            </TouchableOpacity>
        );
    };

    if (loading && !refreshing) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <FlatList
                data={history}
                renderItem={renderItem}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="document-text-outline" size={64} color={COLORS.border} />
                        <Text style={styles.emptyText}>No scan history found.</Text>
                        <TouchableOpacity onPress={() => router.push("/(farmer)/scan")}>
                            <Text style={styles.emptyAction}>Start your first scan</Text>
                        </TouchableOpacity>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    listContent: {
        padding: SPACING.md,
    },
    historyCard: {
        marginBottom: SPACING.md,
    },
    cardContent: {
        flexDirection: "row",
        alignItems: "center",
    },
    infoSection: {
        flex: 1,
    },
    cropTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.text,
    },
    dateText: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: RADIUS.sm,
        marginHorizontal: SPACING.sm,
    },
    statusText: {
        fontSize: 12,
        fontWeight: "700",
    },
    centered: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    emptyContainer: {
        flex: 1,
        alignItems: "center",
        marginTop: 100,
    },
    emptyText: {
        marginTop: SPACING.md,
        fontSize: 16,
        color: COLORS.textSecondary,
        fontWeight: "600",
    },
    emptyAction: {
        marginTop: SPACING.sm,
        color: COLORS.primary,
        fontWeight: "700",
    },
});
