import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { supabase } from '../lib/supabase';

const screenWidth = Dimensions.get("window").width;

export default function ReportsScreen() {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({
    totalIncome: 0,
    totalTickets: 0,
    servicesIncome: 0,
    partsIncome: 0
  });

  useEffect(() => {
    fetchDailyReport();
  }, []);

  const fetchDailyReport = async () => {
    setLoading(true);
    
    // Obtenemos la fecha de hoy a las 00:00:00 para filtrar
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const isoStartOfDay = startOfDay.toISOString();

    try {
      // 1. Consultar los tickets de hoy
      const { data: salesData, error: salesError } = await supabase
        .from('sales')
        .select('id, total')
        .gte('created_at', isoStartOfDay);

      if (salesError) throw salesError;

      let income = 0;
      let tickets = salesData ? salesData.length : 0;
      let salesIds = [];

      if (salesData && salesData.length > 0) {
        income = salesData.reduce((acc, curr) => acc + Number(curr.total), 0);
        salesIds = salesData.map(sale => sale.id);
      }

      // 2. Consultar el detalle de esas ventas para separar Mano de Obra vs Refacciones
      let sIncome = 0;
      let pIncome = 0;

      if (salesIds.length > 0) {
        const { data: detailsData, error: detailsError } = await supabase
          .from('sale_details')
          .select('subtotal, product_name')
          .in('sale_id', salesIds);

        if (detailsError) throw detailsError;

        detailsData.forEach(item => {
          // Si el nombre dice "Mano de Obra", lo sumamos a servicios, si no, a refacciones/materiales
          if (item.product_name.includes('Mano de Obra')) {
            sIncome += Number(item.subtotal);
          } else {
            pIncome += Number(item.subtotal);
          }
        });
      }

      setKpis({
        totalIncome: income,
        totalTickets: tickets,
        servicesIncome: sIncome,
        partsIncome: pIncome
      });

    } catch (error) {
      console.error('Error al cargar reportes:', error.message);
    } finally {
      setLoading(false);
    }
  };

  // Configuración de datos para la gráfica de pastel
  const chartData = [
    {
      name: 'Servicios',
      population: kpis.servicesIncome,
      color: '#2196F3',
      legendFontColor: '#333',
      legendFontSize: 14
    },
    {
      name: 'Refacciones',
      population: kpis.partsIncome,
      color: '#4CAF50',
      legendFontColor: '#333',
      legendFontSize: 14
    }
  ];

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color="#9C27B0" />
        <Text style={{ textAlign: 'center', marginTop: 10 }}>Calculando métricas del día...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Resumen del Día</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchDailyReport}>
          <Text style={styles.refreshBtnText}>🔄 Actualizar</Text>
        </TouchableOpacity>
      </View>

      {/* Tarjetas de KPIs */}
      <View style={styles.kpiContainer}>
        <View style={[styles.kpiCard, { backgroundColor: '#E3F2FD', borderColor: '#2196F3' }]}>
          <Text style={styles.kpiLabel}>Ingresos Hoy</Text>
          <Text style={[styles.kpiValue, { color: '#1976D2' }]}>${kpis.totalIncome.toFixed(2)}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: '#E8F5E9', borderColor: '#4CAF50' }]}>
          <Text style={styles.kpiLabel}>Tickets (Ventas)</Text>
          <Text style={[styles.kpiValue, { color: '#388E3C' }]}>{kpis.totalTickets}</Text>
        </View>
      </View>

      {/* Gráfica Comparativa */}
      <Text style={styles.chartTitle}>Ingresos: Mano de Obra vs Material</Text>
      {kpis.totalIncome > 0 ? (
        <View style={styles.chartContainer}>
          <PieChart
            data={chartData}
            width={screenWidth - 40}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            }}
            accessor={"population"}
            backgroundColor={"transparent"}
            paddingLeft={"15"}
            absolute // Muestra el valor real en lugar del porcentaje
          />
        </View>
      ) : (
        <View style={styles.emptyChart}>
          <Text style={styles.emptyChartText}>No hay ventas registradas el día de hoy.</Text>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  refreshBtn: { backgroundColor: '#9C27B0', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8 },
  refreshBtnText: { color: '#FFF', fontWeight: 'bold' },
  kpiContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  kpiCard: { width: '48%', padding: 20, borderRadius: 10, borderWidth: 1, alignItems: 'center', elevation: 2 },
  kpiLabel: { fontSize: 14, color: '#555', marginBottom: 5, fontWeight: 'bold' },
  kpiValue: { fontSize: 24, fontWeight: 'bold' },
  chartTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  chartContainer: { backgroundColor: '#FFF', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#DDD', elevation: 2, alignItems: 'center', marginBottom: 40 },
  emptyChart: { backgroundColor: '#FFF', padding: 40, borderRadius: 10, borderWidth: 1, borderColor: '#DDD', alignItems: 'center' },
  emptyChartText: { color: '#999', fontSize: 16 }
});