import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    ActivityIndicator,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Card } from "../../../src/components/Card";
import { COLORS, SPACING, RADIUS } from "../../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../../src/services/api";

export default function ReportDetailScreen() {
    const { id } = useLocalSearchParams();
    const [report, setReport] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const response = await api.get(`/crops/${id}`);
                setReport(response.data.data);
            } catch (error) {
                console.error("Fetch report error:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchReport();
    }, [id]);

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    if (!report) {
        return (
            <View style={styles.centered}>
                <Text style={styles.errorText}>Report not found or failed to load.</Text>
            </View>
        );
    }


    const { mlResults, imageUrl, recommendations } = report;

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Card style={styles.imageCard}>
                <Image source={{ uri: imageUrl }} style={styles.image} />
            </Card>

            <Card style={styles.resultCard}>
                <View style={styles.resultHeader}>
                    <View>
                        <Text style={styles.resultLabel}>AI Prediction</Text>
                        <Text style={styles.resultTitle}>{mlResults.healthStatus || "Analyzing..."}</Text>
                    </View>
                    <View style={styles.confidenceCircle}>
                        <Text style={styles.confidenceValue}>{Math.round(mlResults.confidence * 100)}%</Text>
                        <Text style={styles.confidenceLabel}>Conf.</Text>
                    </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.infoRow}>
                    <Ionicons name="medical" size={20} color={COLORS.primary} />
                    <View style={styles.infoTextContainer}>
                        <Text style={styles.infoLabel}>Disease Identified</Text>
                        <Text style={styles.infoValue}>{mlResults.cropType || "N/A"}</Text>
                    </View>
                </View>
            </Card>

            <Text style={styles.sectionTitle}>Suggested Treatment</Text>
            <Card variant="outlined" style={styles.recommendationCard}>
                {recommendations && recommendations.length > 0 ? (
                    recommendations.map((rec: string, index: number) => (
                        <View key={index} style={styles.recommendationItem}>
                            <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                            <Text style={styles.recommendationText}>{rec}</Text>
                        </View>
                    ))
                ) : (
                    <Text style={styles.noInfoText}>No specific recommendations available yet.</Text>
                )}
            </Card>

            {report.officerNote && (
                <>
                    <Text style={styles.sectionTitle}>Officer Notes</Text>
                    <Card style={styles.officerNoteCard}>
                        <Text style={styles.officerNoteText}>{report.officerNote}</Text>
                        <Text style={styles.officerNoteFooter}>Reviewer: {report.officerName || "Agricultural Officer"}</Text>
                    </Card>
                </>
            )}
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
    centered: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: SPACING.xl,
    },
    errorText: {
        fontSize: 16,
        color: COLORS.error,
        textAlign: "center",
        fontWeight: "600",
    },
    imageCard: {

        padding: 0,
        overflow: "hidden",
        height: 250,
        marginBottom: SPACING.md,
    },
    image: {
        width: "100%",
        height: "100%",
        resizeMode: "cover",
    },
    resultCard: {
        marginBottom: SPACING.lg,
    },
    resultHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    resultLabel: {
        fontSize: 12,
        color: COLORS.textSecondary,
        fontWeight: "600",
        textTransform: "uppercase",
    },
    resultTitle: {
        fontSize: 24,
        fontWeight: "800",
        color: COLORS.primary,
        marginTop: 2,
    },
    confidenceCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: COLORS.primary + "10",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: COLORS.primary,
    },
    confidenceValue: {
        fontSize: 14,
        fontWeight: "800",
        color: COLORS.primary,
    },
    confidenceLabel: {
        fontSize: 9,
        color: COLORS.primary,
        textTransform: "uppercase",
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: SPACING.md,
    },
    infoRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    infoTextContainer: {
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        color: COLORS.textSecondary,
    },
    infoValue: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.text,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: SPACING.md,
        marginTop: SPACING.sm,
    },
    recommendationCard: {
        marginBottom: SPACING.lg,
    },
    recommendationItem: {
        flexDirection: "row",
        gap: 10,
        marginBottom: SPACING.sm,
    },
    recommendationText: {
        fontSize: 14,
        color: COLORS.text,
        flex: 1,
        lineHeight: 20,
    },
    noInfoText: {
        color: COLORS.textSecondary,
        fontStyle: "italic",
    },
    officerNoteCard: {
        backgroundColor: COLORS.white,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.secondary,
        marginBottom: SPACING.xl,
    },
    officerNoteText: {
        fontSize: 14,
        color: COLORS.text,
        lineHeight: 22,
    },
    officerNoteFooter: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: SPACING.md,
        fontWeight: "600",
    },
});
