import { View, Text, StyleSheet, ScrollView } from "react-native";
import { Card } from "../../src/components/Card";
import { COLORS, SPACING, RADIUS } from "../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";

export default function OfficerDashboard() {
    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.pageTitle}>Regional Overview</Text>

            {/* Summary Cards */}
            <View style={styles.statsGrid}>
                <Card style={[styles.statCard, { backgroundColor: COLORS.primary }]}>
                    <Ionicons name="people" size={24} color={COLORS.white} />
                    <Text style={styles.statLabelLight}>Total Farmers</Text>
                    <Text style={styles.statValueLight}>1,240</Text>
                </Card>
                <Card style={styles.statCard}>
                    <Ionicons name="time" size={24} color={COLORS.secondary} />
                    <Text style={styles.statLabel}>Pending Reviews</Text>
                    <Text style={styles.statValue}>28</Text>
                </Card>
                <Card style={styles.statCard}>
                    <Ionicons name="alert-circle" size={24} color={COLORS.error} />
                    <Text style={styles.statLabel}>Flagged Cases</Text>
                    <Text style={styles.statValue}>5</Text>
                </Card>
                <Card style={styles.statCard}>
                    <Ionicons name="checkmark-done" size={24} color={COLORS.success} />
                    <Text style={styles.statLabel}>Resolved Today</Text>
                    <Text style={styles.statValue}>14</Text>
                </Card>
            </View>

            <Text style={styles.sectionTitle}>Disease Distribution</Text>
            <Card variant="outlined" style={styles.chartPlaceholder}>
                <View style={styles.chartHeader}>
                    <Text style={styles.chartTitle}>Top Reported Diseases</Text>
                    <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.textSecondary} />
                </View>

                {/* Mock Chart Rows */}
                <View style={styles.chartContent}>
                    {[
                        { label: 'Lumpy Skin', value: 45, color: '#FF5252' },
                        { label: 'Foot & Mouth', value: 30, color: '#FFAB40' },
                        { label: 'Anthrax', value: 15, color: '#7C4DFF' },
                        { label: 'Healthy', value: 10, color: '#69F0AE' },
                    ].map((item, idx) => (
                        <View key={idx} style={styles.chartRow}>
                            <View style={styles.labelContainer}>
                                <Text style={styles.chartItemLabel}>{item.label}</Text>
                                <Text style={styles.chartItemValue}>{item.value}%</Text>
                            </View>
                            <View style={styles.barBackground}>
                                <View style={[styles.barFill, { width: `${item.value}%`, backgroundColor: item.color }]} />
                            </View>
                        </View>
                    ))}
                </View>
            </Card>

            <Text style={styles.sectionTitle}>Urgent Notifications</Text>
            <Card style={styles.notificationCard}>
                <View style={styles.notifHeader}>
                    <View style={styles.notifDot} />
                    <Text style={styles.notifTitle}>New Outbreak Alert</Text>
                </View>
                <Text style={styles.notifBody}>
                    Increased reporting of Foot & Mouth disease in North District. Please prioritize these reviews.
                </Text>
                <Text style={styles.notifTime}>2 hours ago</Text>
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
    pageTitle: {
        fontSize: 24,
        fontWeight: "800",
        color: COLORS.text,
        marginBottom: SPACING.md,
    },
    statsGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.md,
        marginBottom: SPACING.xl,
    },
    statCard: {
        width: "47.5%",
        padding: SPACING.md,
    },
    statLabel: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: 8,
    },
    statValue: {
        fontSize: 22,
        fontWeight: "800",
        color: COLORS.text,
        marginTop: 2,
    },
    statLabelLight: {
        fontSize: 12,
        color: "rgba(255,255,255,0.8)",
        marginTop: 8,
    },
    statValueLight: {
        fontSize: 22,
        fontWeight: "800",
        color: COLORS.white,
        marginTop: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: SPACING.md,
    },
    chartPlaceholder: {
        padding: SPACING.lg,
        marginBottom: SPACING.xl,
    },
    chartHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: SPACING.lg,
    },
    chartTitle: {
        fontSize: 15,
        fontWeight: "600",
        color: COLORS.text,
    },
    chartContent: {
        gap: SPACING.md,
    },
    chartRow: {
        marginBottom: 4,
    },
    labelContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 4,
    },
    chartItemLabel: {
        fontSize: 13,
        color: COLORS.text,
        fontWeight: "500",
    },
    chartItemValue: {
        fontSize: 12,
        color: COLORS.textSecondary,
        fontWeight: "600",
    },
    barBackground: {
        height: 6,
        backgroundColor: COLORS.border,
        borderRadius: 3,
        overflow: "hidden",
    },
    barFill: {
        height: "100%",
        borderRadius: 3,
    },
    notificationCard: {
        borderLeftWidth: 4,
        borderLeftColor: COLORS.error,
        marginBottom: SPACING.xl,
    },
    notifHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: 4,
    },
    notifDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.error,
    },
    notifTitle: {
        fontSize: 15,
        fontWeight: "700",
        color: COLORS.text,
    },
    notifBody: {
        fontSize: 14,
        color: COLORS.textSecondary,
        lineHeight: 20,
    },
    notifTime: {
        fontSize: 11,
        color: 'rgba(0,0,0,0.3)',
        marginTop: 8,
        fontWeight: "600",
    },
});
