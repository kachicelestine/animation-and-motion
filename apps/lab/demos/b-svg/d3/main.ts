import * as d3 from 'd3';
import { $ } from '@lab/util';

/* ---------- Bar chart ---------- */
type Datum = { id: string; value: number };
const W = 800, H = 320, M = { top: 20, right: 20, bottom: 30, left: 40 };
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
let nextLetter = 8;
let data: Datum[] = letters.slice(0, 8).map((id) => ({ id, value: Math.round(Math.random() * 90 + 10) }));

const svg = d3.select('#bars');
const x = d3.scaleBand<string>().range([M.left, W - M.right]).padding(0.15);
const y = d3.scaleLinear().domain([0, 100]).range([H - M.bottom, M.top]);
const gBars = svg.append('g');
const gAxis = svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${H - M.bottom})`);
svg.append('g').attr('class', 'axis').attr('transform', `translate(${M.left},0)`).call(d3.axisLeft(y).ticks(5));

const easeSel = $<HTMLSelectElement>('#ease');
const sortBox = $<HTMLInputElement>('#sort');

function render() {
  const shown = sortBox.checked ? [...data].sort((a, b) => b.value - a.value) : data;
  x.domain(shown.map((d) => d.id));
  const ease = (d3 as unknown as Record<string, (t: number) => number>)[easeSel.value];
  const t = svg.transition().duration(800).ease(ease);

  gAxis.transition(t).call(d3.axisBottom(x));

  gBars.selectAll<SVGRectElement, Datum>('rect')
    .data(shown, (d) => d.id) // the key function: match bars by id, not by index
    .join(
      (enter) => enter.append('rect')
        .attr('x', (d) => x(d.id)!)
        .attr('width', x.bandwidth())
        .attr('y', y(0))
        .attr('height', 0)
        .attr('rx', 4)
        .attr('fill', '#7dffb0'),
      (update) => update.attr('fill', '#8ab4ff'),
      (exit) => exit.attr('fill', '#ff6b6b').call((sel) => sel.transition(t).attr('y', y(0)).attr('height', 0).remove()),
    )
    .transition(t)
    .attr('x', (d) => x(d.id)!)
    .attr('width', x.bandwidth())
    .attr('y', (d) => y(d.value))
    .attr('height', (d) => y(0) - y(d.value))
    .transition()
    .duration(400)
    .attr('fill', '#8ab4ff');
}

$('#shuffle').addEventListener('click', () => { data = data.map((d) => ({ ...d, value: Math.round(Math.random() * 90 + 10) })); render(); });
$('#add').addEventListener('click', () => {
  if (nextLetter >= letters.length) return;
  data = [...data, { id: letters[nextLetter++], value: Math.round(Math.random() * 90 + 10) }];
  render();
});
$('#remove').addEventListener('click', () => {
  if (data.length <= 1) return;
  data = data.filter((_, i) => i !== Math.floor(Math.random() * data.length));
  render();
});
sortBox.addEventListener('change', render);
render();

/* ---------- Donut with an angle tween ---------- */
type Slice = d3.PieArcDatum<number>;
const pie = d3.pie<number>().sort(null);
const arc = d3.arc<Slice>().innerRadius(80).outerRadius(140).padAngle(0.02).cornerRadius(6);
const color = d3.scaleOrdinal<number, string>().range(['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd166', '#b48aff']);
const randomData = () => d3.range(5).map(() => Math.random() * 10 + 2);

const donut = d3.select('#donut');
let arcs = pie(randomData());
const paths = donut.selectAll<SVGPathElement, Slice>('path')
  .data(arcs)
  .join('path')
  .attr('fill', (_, i) => color(i))
  .attr('d', arc)
  .each(function (d) { (this as SVGPathElement & { _current: Slice })._current = d; });

$('#donut-btn').addEventListener('click', () => {
  arcs = pie(randomData());
  paths.data(arcs).transition().duration(900).ease(d3.easeCubicInOut)
    .attrTween('d', function (d) {
      const el = this as SVGPathElement & { _current: Slice };
      const i = d3.interpolate(el._current, d); // interpolates startAngle / endAngle as numbers
      el._current = d;
      return (t) => arc(i(t))!;
    });
});

/* ---------- Staggered dots ---------- */
const dots = d3.select('#dots');
const grid = d3.range(12 * 7).map((i) => ({ cx: 30 + (i % 12) * 31, cy: 35 + Math.floor(i / 12) * 32 }));
const circles = dots.selectAll('circle').data(grid).join('circle')
  .attr('cx', (d) => d.cx).attr('cy', (d) => d.cy).attr('r', 6).attr('fill', '#2b4a86');

$('#dots-btn').addEventListener('click', () => {
  circles.interrupt()
    .transition().delay((d) => d.cx * 2 + d.cy * 1.5).duration(300).ease(d3.easeBackOut)
    .attr('r', 12).attr('fill', '#ff7ab6')
    .transition().duration(500).ease(d3.easeCubicOut)
    .attr('r', 6).attr('fill', '#2b4a86');
});
