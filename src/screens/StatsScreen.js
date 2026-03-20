import React, { useContext, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { PetContext } from '../context/PetContext';
import { useTheme } from '../context/ThemeContext';

export default function StatsScreen() {
  const { pets, activities } = useContext(PetContext);
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  // Total activities per pet
  const petActivityCounts = useMemo(() => {
    return pets.map(pet => ({
      label: pet.name,
      value: activities.filter(a => a.petId === pet.id).length,
    }));
  }, [pets, activities]);

  // Activity type distribution
  const typeCounts = useMemo(() => {
    const counts = {};
    activities.forEach(a => {
      counts[a.type] = (counts[a.type] || 0) + 1;
    });
    const typeColors = {
      feeding: colors.primary,
      walk: colors.accent,
      vet: colors.error,
      medication: colors.warning,
      other: colors.textSecondary,
    };
    return Object.entries(counts).map(([type, count]) => ({
      label: type,
      value: count,
      color: typeColors[type] || colors.primaryLight,
    }));
  }, [activities]);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Overview</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{pets.length}</Text>
            <Text style={styles.statLabel}>Pets</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{activities.length}</Text>
            <Text style={styles.statLabel}>Activities</Text>
          </View>
        </View>
      </View>

      {petActivityCounts.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.title}>Activities per Pet</Text>
          <BarChart
            data={petActivityCounts}
            barWidth={40}
            spacing={20}
            roundedTop
            roundedBottom
            hideRules
            xAxisThickness={1}
            yAxisThickness={1}
            yAxisTextStyle={{ color: colors.textSecondary }}
            xAxisLabelTextStyle={{ color: colors.textSecondary }}
            noOfSections={4}
            maxValue={Math.max(...petActivityCounts.map(d => d.value), 1)}
            barBorderRadius={4}
            frontColor={colors.primary}
          />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.emptyText}>No activity data yet.</Text>
        </View>
      )}

      {typeCounts.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.title}>Activity Types</Text>
          <PieChart
            data={typeCounts}
            donut
            showGradient
            sectionAutoFocus
            radius={100}
            innerRadius={50}
            innerCircleColor={colors.surface}
            centerLabelComponent={() => (
              <Text style={{ fontSize: 22, fontWeight: 'bold', color: colors.text }}>
                {activities.length}
              </Text>
            )}
          />
          <View style={styles.legendContainer}>
            {typeCounts.map((item, index) => (
              <View key={index} style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: item.color }]} />
                <Text style={styles.legendText}>
                  {item.label}: {item.value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.emptyText}>No type data yet.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  card: {
    backgroundColor: colors.surface,
    margin: 16,
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, color: colors.text },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statNumber: { fontSize: 32, fontWeight: 'bold', color: colors.primary },
  statLabel: { fontSize: 14, color: colors.textSecondary },
  emptyText: { textAlign: 'center', color: colors.textSecondary, fontSize: 16 },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
    marginVertical: 4,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 4,
  },
  legendText: {
    fontSize: 14,
    color: colors.text,
  },
});