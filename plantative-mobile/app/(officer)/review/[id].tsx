import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    ActivityIndicator,
    TextInput,
    Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Card } from "../../../src/components/Card";
import { Button } from "../../../src/components/Button";
import { COLORS, SPACING, RADIUS } from "../../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../../src/services/api";

export default function ReviewDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [report, setReport] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [notes, setNotes] = useState("");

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

    const handleDecision = async (status: 'Approved' | 'Rejected' | 'Sent Back') => {
        try {
            setSubmitting(true);
            // In a real app, this would be a PATCH/PUT to update report status
            await new Promise(resolve => setTimeout(resolve, 1000)); // Mocking API call

            Alert.alert("Success", `Report has been ${status.toLowerCase()}.`);
            router.back();
        } catch (error) {
            Alert.alert("Error", "Failed to update report status.");
        } finally {
            setSubmitting(false);
        }
    };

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
                <Text style={styles.errorText}>Failed to load report. Please try again.</Text>
                <Button title="Go Back" onPress={() => router.back()} style={{ marginTop: 20 }} />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Card style={styles.imageCard}>
                <Image source={{ uri: report.imageUrl }} style={styles.image} />
            </Card>

            <Card style={styles.detailCard}>
                <View style={styles.detailHeader}>
                    <View>
                        <Text style={styles.farmerLabel}>Farmer Submission</Text>
                        <Text style={styles.farmerName}>{report.farmerName || "Farmer User"}</Text>
                    </View>
                    {report.mlResults.confidence < 0.7 && (
                        <View style={styles.urgentBadge}>
                            <Text style={styles.urgentText}>Low Confidence</Text>
                        </View>
                    )}
                </View>

                <View style={styles.divider} />

                <View style={styles.predictionRow}>
                    <Card variant="outlined" style={styles.predictionHalf}>
                        <Text style={styles.smallLabel}>AI PREDICTION</Text>
                        <Text style={styles.predictionValue}>{report.mlResults.healthStatus}</Text>
                    </Card>
                    <Card variant="outlined" style={styles.predictionHalf}>
                        <Text style={styles.smallLabel}>CONFIDENCE</Text>
                        <Text style={styles.predictionValue}>{Math.round(report.mlResults.confidence * 100)}%</Text>
                    </Card>
                </View>

                <Text style={styles.sectionTitle}>Review Notes</Text>
                <TextInput
                    style={styles.notesInput}
                    placeholder="Add clinical observations or treatment advice..."
                    multiline
                    numberOfLines={4}
                    value={notes}
                    onChangeText={setNotes}
                    textAlignVertical="top"
                />

                <View style={styles.buttonStack}>
                    <Button
                        title="Approve Analysis"
                        onPress={() => handleDecision('Approved')}
                        loading={submitting}
                        style={styles.approveButton}
                    />
                    <View style={styles.buttonRow}>
                        <Button
                            title="Send Back"
                            variant="outline"
                            onPress={() => handleDecision('Sent Back')}
                            style={styles.halfButton}
                        />
                        <Button
                            title="Reject"
                            variant="danger"
                            onPress={() => handleDecision('Rejected')}
                            style={styles.halfButton}
                        />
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
    centered: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    errorText: {
        color: COLORS.error,
        fontSize: 14,
        fontWeight: "600",
        textAlign: "center",
        marginTop: SPACING.lg,
    },
    imageCard: {

        padding: 0,
        overflow: "hidden",
        height: 300,
        marginBottom: SPACING.md,
    },
    image: {
        width: "100%",
        height: "100%",
        resizeMode: "cover",
    },
    detailCard: {
        padding: SPACING.lg,
        marginBottom: SPACING.xl,
    },
    detailHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
    },
    farmerLabel: {
        fontSize: 12,
        color: COLORS.textSecondary,
        fontWeight: "600",
        textTransform: "uppercase",
    },
    farmerName: {
        fontSize: 20,
        fontWeight: "800",
        color: COLORS.text,
        marginTop: 2,
    },
    urgentBadge: {
        backgroundColor: COLORS.error + "15",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: RADIUS.sm,
    },
    urgentText: {
        fontSize: 11,
        color: COLORS.error,
        fontWeight: "700",
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: SPACING.md,
    },
    predictionRow: {
        flexDirection: "row",
        gap: SPACING.md,
        marginBottom: SPACING.lg,
    },
    predictionHalf: {
        flex: 1,
        padding: SPACING.md,
        backgroundColor: COLORS.background,
    },
    smallLabel: {
        fontSize: 10,
        color: COLORS.textSecondary,
        fontWeight: "700",
        marginBottom: 4,
    },
    predictionValue: {
        fontSize: 16,
        fontWeight: "800",
        color: COLORS.primary,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: SPACING.sm,
    },
    notesInput: {
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        minHeight: 100,
        fontSize: 14,
        marginBottom: SPACING.xl,
    },
    buttonStack: {
        gap: SPACING.md,
    },
    approveButton: {
        backgroundColor: COLORS.success,
    },
    buttonRow: {
        flexDirection: "row",
        gap: SPACING.md,
    },
    halfButton: {
        flex: 1,
    },
});
