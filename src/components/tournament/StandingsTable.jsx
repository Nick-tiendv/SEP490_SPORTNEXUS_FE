// Bảng xếp hạng một bảng (dữ liệu GET /standings, BE đã xếp hạng sẵn) kèm khung tiêu chí xếp hạng.
// BT / BB chỉ hiện với môn tính bàn / điểm (bóng đá, bóng rổ); môn tính theo ván thì HS là hiệu số ván.
import { sportRule } from './bracketModel.js'

const signed = (value) => (value > 0 ? `+${value}` : String(value ?? 0))

export default function StandingsTable({ rows = [], title = 'Bảng xếp hạng', sportName = '', qualified, hovered = '', onHover }) {
  if (!rows.length) return null
  const rule = sportRule(sportName)
  return (
    <div className="snx-bk-standings">
      <div>
        <h4>{title}</h4>
        <div className="snx-table-wrap">
          <table className="snx-table">
            <thead>
              <tr>
                <th>#</th><th>Đội</th><th>Trận</th><th>T</th>{rule.draws && <th>H</th>}<th>B</th>
                {rule.goals && <><th>BT</th><th>BB</th></>}
                <th>HS</th><th>Điểm</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.participantId || row.name}
                  className={[qualified?.has(row.name) && 'is-in', row.name === hovered && 'is-hot'].filter(Boolean).join(' ') || undefined}
                  onMouseEnter={onHover ? () => onHover(row.name) : undefined}
                  onMouseLeave={onHover ? () => onHover('') : undefined}
                >
                  <td>{row.rank}</td>
                  <td>{row.name}</td>
                  <td>{row.played}</td>
                  <td>{row.won}</td>
                  {rule.draws && <td>{row.drawn}</td>}
                  <td>{row.lost}</td>
                  {rule.goals && <><td>{row.scored}</td><td>{row.scored - row.diff}</td></>}
                  <td>{signed(row.diff)}</td>
                  <td><strong>{row.points}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <aside className="snx-bk-rules">
        <h4>Cách xếp hạng</h4>
        <ol>
          <li>Tổng điểm (thắng {rule.winPoints}{rule.draws ? ', hòa 1' : ''}, thua 0)</li>
          <li>Đối đầu (khi 2 đội bằng điểm)</li>
          <li>Hiệu số {rule.unit} thắng – thua (HS)</li>
          <li>Số {rule.goals ? `${rule.unit} ghi được (BT)` : 'điểm ghi được'}</li>
        </ol>
        <p>
          T: thắng · {rule.draws ? 'H: hòa · ' : ''}B: thua{rule.goals ? ` · BT: ${rule.unit} thắng · BB: ${rule.unit} thua` : ''} · HS: hiệu số
          {qualified?.size ? ' · Xanh: vào vòng loại trực tiếp' : ''}
        </p>
      </aside>
    </div>
  )
}
