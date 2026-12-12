import ProjectCatalogPage from '@/components/pages/ProjectCatalogPage';
import { requireUser } from '@/core/auth'
import { getProjectSupervisorsList } from '@/Interfaces/getters/project.getters';
import { ProjectSupervisor } from '@/modules/project/types';
import { getCurrentApplicationLanguage } from '@/modules/translation/services/application-language.service';


const ManagerProjectsPage =async () => {
  await requireUser();
  const locale  = await getCurrentApplicationLanguage();
  const supervisorsList = await getProjectSupervisorsList();
  let list:ProjectSupervisor[] =[];
  if("error" in supervisorsList){
    console.error("Couldn't retrieve project supervisors lists");
  }else list= supervisorsList.data;

  return <ProjectCatalogPage locale={locale} isSupervisor={true} supervisorsList={list} />
}

export default ManagerProjectsPage;