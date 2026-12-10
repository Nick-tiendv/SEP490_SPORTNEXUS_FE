import BracketBoard from '../../components/tournament/BracketBoard.jsx'

// Admin chỉ theo dõi: sơ đồ dùng chung với màn Ban tổ chức, thẻ trận không bấm được
export default function TournamentBracket({ rounds, standings, sportName }) {
  if (!rounds.length) return <p className="tournaments-empty">Ban tổ chức chưa tạo nhánh đấu.</p>
  return <BracketBoard rounds={rounds} standings={standings} sportName={sportName} />
}
