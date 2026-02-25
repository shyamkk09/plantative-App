import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING } from "../constants/theme";

export type StatusStep = {
    title: string;
    timestamp?: string;
    status: 'completed' | 'current' | 'pending';
};

interface TimelineProps {
    steps: StatusStep[];
}

export const Timeline = ({ steps }: TimelineProps) => {
    return (
        <View style={styles.container}>
            {steps.map((step, index) => (
                <View key={index} style={styles.stepContainer}>
                    <View style={styles.leftColumn}>
                        <View
                            style={[
                                styles.dot,
                                step.status === 'completed' && styles.dotCompleted,
                                step.status === 'current' && styles.dotCurrent,
                            ]}
                        >
                            {step.status === 'completed' && (
                                <Ionicons name="checkmark" size={12} color={COLORS.white} />
                            )}
                        </View>
                        {index < steps.length - 1 && (
                            <View
                                style={[
                                    styles.line,
                                    step.status === 'completed' && styles.lineCompleted
                                ]}
                            />
                        )}
                    </View>
                    <View style={styles.contentColumn}>
                        <View style={styles.textContainer}>
                            <Text
                                style={[
                                    styles.title,
                                    step.status === 'pending' && styles.titlePending
                                ]}
                            >
                                {step.title}
                            </Text>
                            {step.timestamp && (
                                <Text style={styles.timestamp}>{step.timestamp}</Text>
                            )}
                        </View>
                    </View>
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingVertical: SPACING.md,
    },
    stepContainer: {
        flexDirection: "row",
        minHeight: 60,
    },
    leftColumn: {
        alignItems: "center",
        width: 30,
    },
    dot: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: COLORS.border,
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1,
    },
    dotCompleted: {
        backgroundColor: COLORS.primary,
    },
    dotCurrent: {
        backgroundColor: COLORS.primaryLight,
        borderWidth: 3,
        borderColor: COLORS.white,
        // Add pulse animation would be nice but keeping it simple for now
    },
    line: {
        width: 2,
        flex: 1,
        backgroundColor: COLORS.border,
        marginVertical: 4,
    },
    lineCompleted: {
        backgroundColor: COLORS.primary,
    },
    contentColumn: {
        flex: 1,
        paddingLeft: SPACING.md,
        paddingBottom: SPACING.lg,
    },
    textContainer: {
        marginTop: -2,
    },
    title: {
        fontSize: 15,
        fontWeight: "700",
        color: COLORS.text,
    },
    titlePending: {
        color: COLORS.textSecondary,
        fontWeight: "500",
    },
    timestamp: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
});
