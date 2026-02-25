import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    TextInput,
} from "react-native";
import { useRouter } from "expo-router";
import { Card } from "../../src/components/Card";
import { COLORS, SPACING, RADIUS } from "../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/services/api";

export default function ReviewQueueScreen() {
    const router = useRouter();
    const [queue, setQueue] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState("");

    const fetchQueue = async () => {
        try {
            // In a real app, this would be an officer-specific endpoint
            const response = await api.get("/crops/history?limit=50");
            setQueue(response.data.data);
        } catch (error) {
            console.error("Fetch queue error:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchQueue();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchQueue();
    };

    const filteredQueue = queue.filter(item =>
        (item.mlResults?.cropType || "").toLowerCase().includes(filter.toLowerCase()) ||
        (item.farmerName || "Farmer").toLowerCase().includes(filter.toLowerCase())
    );

    const renderItem = ({ item }: { item: any }) => {
        const isUrgent = item.mlResults?.confidence < 0.7;

        return (
            <TouchableOpacity
                onPress={() => router.push({
                    pathname: "/(officer)/review/[id]",
                    params: { id: item._id }
                })}
            >
                <Card variant="elevated" style={[styles.queueCard, isUrgent && styles.urgentCard]}>
                    <View style={styles.cardHeader}>
                        <View style={isUrgent ? styles.urgentIcon : styles.normalIcon}>
                            <Ionicons
                                name={isUrgent ? "alert-circle" : "document-text"}
                                size={24}
                                color={isUrgent ? COLORS.error : COLORS.primary}
                            />
                        </View>
                        <View style={styles.infoSection}>
                            <Text style={styles.farmerName}>{item.farmerName || "Farmer User"}</Text>
                            <Text style={styles.cropInfo}>{item.mlResults?.cropType} • {Math.round(item.mlResults?.confidence * 100)}% Conf.</Text>
                        </View>
                        <View style={styles.statusSection}>
                            <Text style={styles.timeText}>2h ago</Text>
                            <Ionicons name="chevron-forward" size={18} color={COLORS.border} />
                        </View>
                    </View>
                </Card>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={COLORS.textSecondary} style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search by farmer or disease..."
                    value={filter}
                    onChangeText={setFilter}
                />
            </View>

            <FlatList
                data={filteredQueue}
                renderItem={renderItem}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
                }
                ListHeaderComponent={
                    <View style={styles.listHeader}>
                        <Text style={styles.headerTitle}>Open Submissions</Text>
                        <Text style={styles.headerCount}>{filteredQueue.length} items</Text>
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.centered}>
                        <Text style={styles.emptyText}>No reviews in the queue.</Text>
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
    searchContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.white,
        margin: SPACING.md,
        paddingHorizontal: SPACING.md,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchIcon: {
        marginRight: SPACING.sm,
    },
    searchInput: {
        flex: 1,
        height: 48,
        fontSize: 14,
    },
    listContent: {
        padding: SPACING.md,
        paddingTop: 0,
    },
    listHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "baseline",
        marginBottom: SPACING.md,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: COLORS.text,
    },
    headerCount: {
        fontSize: 13,
        color: COLORS.textSecondary,
        fontWeight: "600",
    },
    queueCard: {
        marginBottom: SPACING.sm,
    },
    urgentCard: {
        borderLeftWidth: 4,
        borderLeftColor: COLORS.error,
    },
    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
    },
    normalIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: COLORS.primary + "15",
        alignItems: "center",
        justifyContent: "center",
        marginRight: SPACING.md,
    },
    urgentIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: COLORS.error + "15",
        alignItems: "center",
        justifyContent: "center",
        marginRight: SPACING.md,
    },
    infoSection: {
        flex: 1,
    },
    farmerName: {
        fontSize: 15,
        fontWeight: "700",
        color: COLORS.text,
    },
    cropInfo: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    statusSection: {
        alignItems: "flex-end",
    },
    timeText: {
        fontSize: 11,
        color: COLORS.textSecondary,
        marginBottom: 4,
    },
    centered: {
        flex: 1,
        paddingTop: 100,
        alignItems: "center",
    },
    emptyText: {
        fontSize: 14,
        color: COLORS.textSecondary,
    },
});
