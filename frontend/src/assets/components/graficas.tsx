import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis} from "recharts";

const datos = [
  { dia: 1, novedades: 14, pendientes: 8 },
  { dia: 2, novedades: 13, pendientes: 6 },
  { dia: 3, novedades: 15, pendientes: 2 },
];

const Grafica = () => {
    return (
        <div className="grafica-container">
            <ResponsiveContainer width="100%" aspect={2}>
                <LineChart data={datos} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="dia" />
                    <Line type="monotone" dataKey="novedades" stroke="#8884d8" />
                    <Line type="monotone" dataKey="pendientes" stroke="#82ca9d" />
                </LineChart>
            </ResponsiveContainer>
        </div>

    );
}

export default Grafica;