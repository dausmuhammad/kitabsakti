export const catalogTeams = [
  { code: "BAS", name: "Bussiness Acquisition Solution" },
  { code: "BPS", name: "Bussiness Processing Solution" },
  { code: "AHS", name: "Account Handling Solution" },
  { code: "AMS", name: "Account Management Solution" },
  { code: "IS", name: "Integration Solution" },
  { code: "ES", name: "Enterprise Solution" },
]

export function catalogTeamGroups(services) {
  return [...catalogTeams, { code: "", name: "Tim belum ditentukan" }].map(team => ({
    ...team, services: services.filter(service => (service.team_code ?? "") === team.code),
  }))
}
