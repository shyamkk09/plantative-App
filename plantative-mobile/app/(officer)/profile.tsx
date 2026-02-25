import { View, Text, StyleSheet } from "react-native";
import { Button } from "../../src/components/Button";
import { Card } from "../../src/components/Card";
import { useAuth } from "../../src/store/auth.store";
import { COLORS, SPACING } from "../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";

export default function OfficerProfile() {
    const { logout, role } = useAuth();

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={[styles.avatar, { borderColor: COLORS.primary }]}>
                    <Ionicons name="shield-checkmark" size={40} color={COLORS.primary} />
                </View>
                <Text style={styles.name}>Officer Name</Text>
                <Text style={styles.role}>Regional {role?.toUpperCase()}</Text>
            </View>

            <Card style={styles.menuCard}>
                <View style={styles.menuItem}>
                    <Ionicons name="documents-outline" size={24} color={COLORS.text} />
                    <Text style={styles.menuText}>My Reviews</Text>
                    <Ionicons name="chevron-forward" size={20} color={COLORS.border} />
                </View>
                <View style={styles.divider} />
                <View style={styles.menuItem}>
                    <Ionicons name="stats-chart-outline" size={24} color={COLORS.text} />
                    <Text style={styles.menuText}>Regional Stats</Text>
                    <Ionicons name="chevron-forward" size={20} color={COLORS.border} />
                </View>
                <View style={styles.divider} />
                <View style={styles.menuItem}>
                    <Ionicons name="business-outline" size={24} color={COLORS.text} />
                    <Text style={styles.menuText}>Organization</Text>
                    <Ionicons name="chevron-forward" size={20} color={COLORS.border} />
                </View>
            </Card>

            <Button
                title="Logout"
                variant="outline"
                onPress={logout}
                style={styles.logoutButton}
                textStyle={{ color: COLORS.error }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        padding: SPACING.lg,
    },
    header: {
        alignItems: "center",
        marginBottom: SPACING.xxl,
        marginTop: SPACING.xl,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: COLORS.white,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: SPACING.md,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    name: {
        fontSize: 22,
        fontWeight: "700",
        color: COLORS.text,
    },
    role: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 4,
        fontWeight: "600",
    },
    menuCard: {
        padding: 0,
        marginBottom: SPACING.xl,
    },
    menuItem: {
        flexDirection: "row",
        alignItems: "center",
        padding: SPACING.md,
        gap: 12,
    },
    menuText: {
        flex: 1,
        fontSize: 16,
        color: COLORS.text,
        fontWeight: "500",
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginHorizontal: SPACING.md,
    },
    logoutButton: {
        borderColor: COLORS.error,
        marginTop: "auto",
        marginBottom: SPACING.xl,
    },
});
