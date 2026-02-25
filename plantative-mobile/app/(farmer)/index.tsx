import { View, Text, StyleSheet, ScrollView, Image } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../../src/components/Button";
import { Card } from "../../src/components/Card";
import { Timeline, StatusStep } from "../../src/components/Timeline";
import { COLORS, SPACING, RADIUS } from "../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";

export default function FarmerDashboard() {
    const router = useRouter();

    const mockSteps: StatusStep[] = [
        { title: "Image Uploaded", timestamp: "Today, 10:30 AM", status: "completed" },
        { title: "AI Analysis Started", timestamp: "Today, 10:31 AM", status: "completed" },
        { title: "Disease Detection Running", status: "current" },
        { title: "Report Generated", status: "pending" },
        { title: "Officer Review", status: "pending" },
    ];

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {/* Hero Section */}
            <Card style={styles.heroCard}>
                <View style={styles.heroContent}>
                    <View style={styles.heroText}>
                        <Text style={styles.greeting}>Hello, Farmer!</Text>
                        <Text style={styles.heroSubtitle}>Ensure your livestock is healthy today.</Text>
                    </View>
                    <View style={styles.iconCircle}>
                        <Ionicons name="sunny" size={32} color={COLORS.secondary} />
                    </View>
                </View>
                <Button
                    title="Scan My Animal"
                    onPress={() => router.push("/(farmer)/scan")}
                    style={styles.scanButton}
                    size="lg"
                />
            </Card>

            {/* Stats Row */}
            <View style={styles.statsRow}>
                <Card style={styles.statCard}>
                    <Text style={styles.statValue}>12</Text>
                    <Text style={styles.statLabel}>Total Scans</Text>
                </Card>
                <Card style={styles.statCard}>
                    <Text style={[styles.statValue, { color: COLORS.success }]}>9</Text>
                    <Text style={styles.statLabel}>Healthy</Text>
                </Card>
                <Card style={styles.statCard}>
                    <Text style={[styles.statValue, { color: COLORS.error }]}>1</Text>
                    <Text style={styles.statLabel}>Action Req.</Text>
                </Card>
            </View>

            {/* Active Tracking */}
            <Text style={styles.sectionTitle}>Active Tracking</Text>
            <Card style={styles.trackingCard}>
                <View style={styles.trackingHeader}>
                    <Ionicons name="flash" size={20} color={COLORS.primary} />
                    <Text style={styles.trackingTitle}>Current Status: Analyzing</Text>
                </View>
                <Timeline steps={mockSteps} />
            </Card>

            {/* Recent History Preview */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent History</Text>
                <Button title="View All" variant="outline" size="sm" style={{ borderWidth: 0 }} />
            </View>

            <Card variant="outlined" style={styles.historyItem}>
                <View style={styles.historyRow}>
                    <View style={styles.historyInfo}>
                        <Text style={styles.historyItemTitle}>Lumpy Skin Detection</Text>
                        <Text style={styles.historyDate}>24 Feb 2026</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: '#E8F5E9' }]}>
                        <Text style={[styles.badgeText, { color: COLORS.success }]}>Healthy</Text>
                    </View>
                </View>
            </Card>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        padding: SPACING.md,
    },
    heroCard: {
        backgroundColor: COLORS.primary,
        marginBottom: SPACING.lg,
    },
    heroContent: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: SPACING.lg,
    },
    heroText: {
        flex: 1,
    },
    greeting: {
        fontSize: 24,
        fontWeight: "800",
        color: COLORS.white,
    },
    heroSubtitle: {
        fontSize: 14,
        color: "#E8F5E9",
        marginTop: 4,
    },
    iconCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        alignItems: "center",
        justifyContent: "center",
    },
    scanButton: {
        backgroundColor: COLORS.white,
    },
    statsRow: {
        flexDirection: "row",
        gap: SPACING.md,
        marginBottom: SPACING.xl,
    },
    statCard: {
        flex: 1,
        alignItems: "center",
        padding: SPACING.md,
    },
    statValue: {
        fontSize: 20,
        fontWeight: "800",
        color: COLORS.primary,
    },
    statLabel: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: SPACING.md,
    },
    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: SPACING.sm,
        marginTop: SPACING.md,
    },
    trackingCard: {
        marginBottom: SPACING.lg,
    },
    trackingHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: SPACING.sm,
        paddingBottom: SPACING.sm,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    trackingTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.primary,
    },
    historyItem: {
        marginBottom: SPACING.sm,
    },
    historyRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    historyInfo: {
        flex: 1,
    },
    historyItemTitle: {
        fontSize: 14,
        fontWeight: "600",
        color: COLORS.text,
    },
    historyDate: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: RADIUS.sm,
    },
    badgeText: {
        fontSize: 12,
        fontWeight: "700",
    },
});
