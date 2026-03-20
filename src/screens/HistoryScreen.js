import React, { useContext, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { PetContext } from '../context/PetContext';
import { VictoryBar, VictoryChart, VictoryTheme, VictoryAxis } from 'victory-native';
import { groupBy, map } from 'lodash';
import { useTheme } from '../context/ThemeContext';

export default function HistoryScreen({ route }) {
  const { petId } = route.params;
  const { activities } = useContext(PetContext);
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const petActivities = activities.filter(a => a.petId === petId);

  // Example: count of each activity type
  const typeCounts = useMemo(() => {
    const grouped = groupBy(petActivities, 'type');
    return map(grouped, (items, type) => ({ type, count: items.length }));
  }, [petActivities]);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Activity Summary</Text>
      {typeCounts.length > 0 ? (
        <VictoryChart theme={VictoryTheme.material} domainPadding={20}>
          <VictoryAxis style={{ tickLabels: { fill: colors.textSecondary }, axis: { stroke: colors.border } }} />
          <VictoryAxis dependentAxis style={{ tickLabels: { fill: colors.textSecondary }, axis: { stroke: colors.border } }} />
          <VictoryBar
            data={typeCounts}
            x="type"
            y="count"
            style={{ data: { fill: colors.primary } }}
          />
        </VictoryChart>
      ) : (
        <Text style={styles.empty}>No activities yet.</Text>
      )}
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginVertical: 16, color: colors.text },
  empty: { textAlign: 'center', marginTop: 50, fontSize: 16, color: colors.textSecondary },
});
